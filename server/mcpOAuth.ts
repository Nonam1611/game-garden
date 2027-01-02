import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  BREED_RECIPES,
  CARE_BOOKS,
  HELPERS,
  HELPER_KEYS,
  MATERIALS,
  MATERIAL_KEYS,
  PLANT_IDS,
  PLANTS,
  THREATS,
  THREAT_KEYS,
  TIERS,
  TRAITS,
  WEATHER_INFO,
  WEEKLY_QUESTS,
} from '../src/game/data.ts';
import { ACHIEVEMENTS } from '../src/game/achievements.ts';
import { formatRecipe, getWeatherAt, getWeatherForecast, localGameHour } from '../src/game/engine.ts';
import {
  dbClearLoginAttempts,
  dbCountLoginAttempt,
  dbFindLocalUserByUsername,
  dbGetGardenSnapshot,
  dbInsertLocalUser,
  dbLoadGardenSave,
  dbUpsertGardenSave,
  dbUpsertGardenSnapshot,
  getSupabaseConfigStatus,
  isSupabaseConfigured,
} from './supabaseStore.ts';

// --- Constants & Ephemeral Bounded Stores ---
const SCOPES_SUPPORTED = ['catalog:read', 'garden:read'] as const;
const AUTH_CODE_TTL_SEC = 300; // 5 minutes
const ACCESS_TOKEN_TTL_SEC = 3600; // 1 hour
const REFRESH_TOKEN_TTL_SEC = 30 * 24 * 3600; // 30 days
const LINK_CODE_TTL_SEC = 15 * 60; // 15 minutes
const LOCAL_SESSION_TTL_SEC = 30 * 24 * 3600; // 30 days
const LOCAL_SESSION_COOKIE = 'vm_session';
const MAX_USED_JTIS = 5000;
const MAX_SNAPSHOTS = 1000;
const MAX_LOCAL_USERS = 2000;
const MAX_FAILED_PIN_ATTEMPTS = 8;
const PIN_LOCKOUT_MS = 10 * 60 * 1000;

interface GardenSnapshot {
  uid: string;
  email: string;
  displayName: string;
  coin: number;
  water: number;
  tk: number;
  essence: number;
  ownedCount: number;
  activePlots: number;
  totalPlots: number;
  afkEnabled: boolean;
  day: number;
  streak: number;
  uiSnapshot?: Record<string, unknown>;
  updatedAt: string;
}

interface LocalUserRecord {
  uid: string;
  usernameKey: string;
  displayName: string;
  salt: string;
  pinHash: string;
  createdAt: string;
}

interface PinAttemptRecord {
  count: number;
  resetAt: number;
}

const g = globalThis as typeof globalThis & {
  __vmOAuthFallbackSecret?: string;
  __vmUsedAuthCodes?: Map<string, number>;
  __vmGardenSnapshots?: Map<string, GardenSnapshot>;
  __vmLocalUsers?: Map<string, LocalUserRecord>;
  __vmPinAttempts?: Map<string, PinAttemptRecord>;
};

const usedAuthCodes = (g.__vmUsedAuthCodes ??= new Map<string, number>());
const gardenSnapshots = (g.__vmGardenSnapshots ??= new Map<string, GardenSnapshot>());
const localUsers = (g.__vmLocalUsers ??= new Map<string, LocalUserRecord>());
const pinAttempts = (g.__vmPinAttempts ??= new Map<string, PinAttemptRecord>());

function getSigningSecret(): string {
  const fromEnv = process.env['MCP_OAUTH_SECRET'];
  if (fromEnv && fromEnv.trim().length >= 16) return fromEnv.trim();
  if (!g.__vmOAuthFallbackSecret) {
    if (process.env['VERCEL']) {
      console.error('[auth] Chưa đặt MCP_OAUTH_SECRET: người chơi sẽ bị đăng xuất thất thường.');
    }
    g.__vmOAuthFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return g.__vmOAuthFallbackSecret;
}

function loadFirebaseConfig(): { apiKey: string; projectId: string; firestoreDatabaseId: string } | null {
  try {
    const filePath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (raw && typeof raw.apiKey === 'string' && typeof raw.projectId === 'string') {
      return {
        apiKey: raw.apiKey,
        projectId: raw.projectId,
        firestoreDatabaseId: raw.firestoreDatabaseId || '(default)',
      };
    }
  } catch {
    // Ignore missing config
  }
  return null;
}

export function getPublicBaseUrl(): string {
  const envUrl = process.env['APP_URL'] || process.env['PUBLIC_BASE_URL'];
  if (envUrl && envUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const vercelProd = process.env['VERCEL_PROJECT_PRODUCTION_URL'];
  if (vercelProd) return `https://${vercelProd}`.replace(/\/+$/, '');
  const vercelUrl = process.env['VERCEL_URL'];
  if (vercelUrl) return `https://${vercelUrl}`.replace(/\/+$/, '');
  return 'http://localhost:3000';
}

// --- Crypto Helpers (HMAC-SHA256 stateless tokens + PKCE S256) ---
function b64urlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function b64urlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

function signToken(prefix: string, payload: Record<string, unknown>): string {
  const data = b64urlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${prefix}.${data}`)
    .digest('base64url');
  return `${prefix}_${data}.${sig}`;
}

function verifyToken<T extends Record<string, unknown>>(
  token: string | undefined,
  expectedPrefix: string
): T | null {
  if (!token || typeof token !== 'string') return null;
  const prefixHead = `${expectedPrefix}_`;
  if (!token.startsWith(prefixHead)) return null;
  const rest = token.slice(prefixHead.length);
  const dotIdx = rest.indexOf('.');
  if (dotIdx <= 0) return null;
  const data = rest.slice(0, dotIdx);
  const sig = rest.slice(dotIdx + 1);
  if (!data || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${expectedPrefix}.${data}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(b64urlDecode(data).toString('utf8')) as T;
    if (typeof parsed['exp'] === 'number' && parsed['exp'] <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sha256B64url(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('base64url');
}

function markAuthCodeUsed(jti: string, expSec: number): boolean {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [k, exp] of usedAuthCodes.entries()) {
    if (exp <= nowSec) usedAuthCodes.delete(k);
  }
  if (usedAuthCodes.has(jti)) return false;
  while (usedAuthCodes.size >= MAX_USED_JTIS) {
    const first = usedAuthCodes.keys().next().value;
    if (!first) break;
    usedAuthCodes.delete(first);
  }
  usedAuthCodes.set(jti, expSec);
  return true;
}

// --- Validation & Escaping Helpers ---
function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidRedirectUri(uri: string): boolean {
  if (!uri || uri.length > 500) return false;
  if (/[\r\n\0]/.test(uri)) return false;
  try {
    const parsed = new URL(uri);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === 'https:') return Boolean(parsed.hostname);
    if (parsed.protocol === 'http:') {
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]';
    }
    return false;
  } catch {
    return false;
  }
}

function normalizeScope(rawScope: string | undefined): string {
  if (!rawScope) return 'catalog:read';
  const requested = rawScope
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => (SCOPES_SUPPORTED as readonly string[]).includes(s));
  const unique = Array.from(new Set(requested));
  return unique.length > 0 ? unique.join(' ') : 'catalog:read';
}

interface DynamicClientPayload extends Record<string, unknown> {
  name: string;
  uris: string[];
  iat: number;
}

function resolveClient(clientId: string): { valid: boolean; name: string; allowedUris: string[] | null } {
  const staticId = process.env['MCP_OAUTH_CLIENT_ID']?.trim();
  if (staticId && safeTimingEqual(clientId, staticId)) {
    return { valid: true, name: 'ChatGPT / Claude Connector', allowedUris: null };
  }
  const dyn = verifyToken<DynamicClientPayload>(clientId, 'vmc');
  if (dyn && Array.isArray(dyn.uris) && dyn.uris.length > 0) {
    return { valid: true, name: String(dyn.name || 'MCP Client').slice(0, 80), allowedUris: dyn.uris };
  }
  return { valid: false, name: 'Unknown Client', allowedUris: [] };
}

function verifyStaticClientSecret(clientId: string, clientSecret: string | undefined): boolean {
  const staticId = process.env['MCP_OAUTH_CLIENT_ID']?.trim();
  const staticSecret = process.env['MCP_OAUTH_CLIENT_SECRET']?.trim();
  if (!staticId || !staticSecret) return true; // Dynamic PKCE public client
  if (!safeTimingEqual(clientId, staticId)) return true;
  if (!clientSecret) return false;
  return safeTimingEqual(clientSecret, staticSecret);
}

// --- Verify Firebase ID Token via Identity Toolkit REST ---
async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string; displayName: string } | null> {
  const cfg = loadFirebaseConfig();
  if (!cfg || !idToken || idToken.length < 20) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; displayName?: string }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u?.email) return null;
    return {
      uid: u.localId,
      email: u.email,
      displayName: u.displayName || u.email.split('@')[0] || 'Người làm vườn',
    };
  } catch {
    return null;
  }
}

// --- Local Username + PIN Authentication (No Firebase Console / OAuth needed) ---
function normalizeUsernameKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ');
}

function hashPin(pin: string, salt: string): string {
  return crypto.scryptSync(pin, salt, 32).toString('base64url');
}

function verifyAnyAuthToken(
  token: string
): Promise<{ uid: string; email: string; displayName: string } | null> {
  if (!token) return Promise.resolve(null);
  if (token.startsWith('vms_')) {
    const parsed = verifyToken<{ uid: string; email: string; name: string }>(token, 'vms');
    if (!parsed?.uid || !parsed?.email) return Promise.resolve(null);
    return Promise.resolve({
      uid: parsed.uid,
      email: parsed.email,
      displayName: parsed.name || 'Người làm vườn',
    });
  }
  return verifyFirebaseIdToken(token);
}

function readCookie(req: IncomingMessage, name: string): string {
  const raw = String(req.headers['cookie'] || '');
  if (!raw) return '';
  const parts = raw.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const k = part.slice(0, eqIdx).trim();
    if (k === name) {
      try {
        return decodeURIComponent(part.slice(eqIdx + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

function isHttpsRequest(req: IncomingMessage): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  if (Boolean(process.env['VERCEL'])) return true;
  return false;
}

function buildSessionCookieHeader(req: IncomingMessage, value: string, maxAgeSec: number): string {
  const attrs = [`${LOCAL_SESSION_COOKIE}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${maxAgeSec}`, 'HttpOnly'];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function verifyCsrfForCookieMutation(req: IncomingMessage): boolean {
  const expectedHost = String(req.headers['x-forwarded-host'] || req.headers['host'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const origin = String(req.headers['origin'] || '').trim();
  const referer = String(req.headers['referer'] || '').trim();
  const source = origin || referer;

  if (source) {
    if (!expectedHost) return false;
    try {
      return new URL(source).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const secFetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  // Non-browser clients / same-origin fetch without Origin header must declare X-Requested-With: fetch
  return String(req.headers['x-requested-with'] || '').trim().toLowerCase() === 'fetch';
}

interface SignedAccountPayload extends Record<string, unknown> {
  uid: string;
  uk: string;
  name: string;
  salt: string;
  hash: string;
  cat: string;
}

// Token tài khoản chứa salt + hash PIN nên phải MÃ HÓA, không chỉ ký
function accountKey(): Buffer {
  return crypto.createHash('sha256').update(`vmu-enc:${getSigningSecret()}`).digest();
}

function openAccountToken(token: string): SignedAccountPayload | null {
  if (!token.startsWith('vmu_e1.')) {
    return verifyToken<SignedAccountPayload>(token, 'vmu'); // token cũ, được thay khi đăng nhập
  }
  try {
    const [, iv, tag, data] = token.split('.').map((part) => Buffer.from(part, 'base64url'));
    const decipher = crypto.createDecipheriv('aes-256-gcm', accountKey(), iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8'));
  } catch {
    return null;
  }
}

/** Đếm lần thử TRƯỚC khi kiểm tra PIN (chặn cả các yêu cầu gửi song song). true = được thử. */
async function takeLoginAttempt(key: string, limit: number, useSupabase: boolean): Promise<boolean> {
  if (useSupabase) {
    const count = await dbCountLoginAttempt(key, Math.round(PIN_LOCKOUT_MS / 1000));
    if (count !== null) return count <= limit;
    console.warn('[auth] Không đếm được lần thử trên Supabase, hãy chạy lại supabase/schema.sql');
  }
  const now = Date.now();
  let rec = pinAttempts.get(key);
  if (!rec || now >= rec.resetAt) {
    if (pinAttempts.size >= MAX_LOCAL_USERS) {
      const first = pinAttempts.keys().next().value;
      if (first) pinAttempts.delete(first);
    }
    rec = { count: 0, resetAt: now + PIN_LOCKOUT_MS };
    pinAttempts.set(key, rec);
  }
  rec.count += 1;
  return rec.count <= limit;
}

function signAccountToken(record: LocalUserRecord): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', accountKey(), iv);
  const payload: SignedAccountPayload = {
    uid: record.uid,
    uk: record.usernameKey,
    name: record.displayName,
    salt: record.salt,
    hash: record.pinHash,
    cat: record.createdAt,
  };
  const data = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return ['vmu_e1', iv, cipher.getAuthTag(), data]
    .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
    .join('.');
}

function makeLocalEmail(usernameKey: string): string {
  const slug = usernameKey.replace(/[^a-z0-9]/g, '').slice(0, 16) || 'gardener';
  return `${slug}@local.vuonmam`;
}

export async function handleLocalAuth(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const storageStatus = getSupabaseConfigStatus();
  const storageMode = storageStatus === 'ok' ? 'supabase' : 'browser';

  // Restore active local session from HttpOnly cookie on page reload
  if (req.method === 'GET') {
    const cookieToken = readCookie(req, LOCAL_SESSION_COOKIE);
    if (!cookieToken || !cookieToken.startsWith('vms_')) {
      sendJson(res, 200, { user: null, storageMode, storageStatus });
      return;
    }
    const parsed = verifyToken<{ uid: string; email: string; name: string }>(cookieToken, 'vms');
    if (!parsed?.uid || !parsed?.email) {
      sendJson(
        res,
        200,
        { user: null, storageMode, storageStatus },
        { 'Set-Cookie': buildSessionCookieHeader(req, '', 0) }
      );
      return;
    }
    sendJson(res, 200, {
      sessionToken: cookieToken,
      expiresIn: LOCAL_SESSION_TTL_SEC,
      storageMode,
      storageStatus,
      user: {
        uid: parsed.uid,
        displayName: parsed.name || 'Người làm vườn',
        email: parsed.email,
      },
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed', message: 'Chỉ hỗ trợ GET/POST.' });
    return;
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await readRawBody(req, 16 * 1024);
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    sendJson(res, 400, { error: 'invalid_json', message: 'Dữ liệu gửi lên không hợp lệ.' });
    return;
  }

  const mode = String(body['mode'] || '').trim();

  if (mode === 'logout') {
    if (!verifyCsrfForCookieMutation(req)) {
      sendJson(res, 403, { error: 'csrf_denied', message: 'Yêu cầu đăng xuất không hợp lệ.' });
      return;
    }
    sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': buildSessionCookieHeader(req, '', 0) }
    );
    return;
  }

  const rawName = String(body['username'] || '').trim().replace(/\s+/g, ' ');
  const pin = String(body['pin'] || '').trim();
  const suppliedAccountToken =
    typeof body['accountToken'] === 'string' ? body['accountToken'].trim() : '';

  if (mode !== 'register' && mode !== 'login') {
    sendJson(res, 400, { error: 'invalid_mode', message: 'Chế độ đăng nhập không hợp lệ.' });
    return;
  }
  if (rawName.length < 2 || rawName.length > 32 || !/^[\p{L}\p{N}_\-.\s]+$/u.test(rawName)) {
    sendJson(res, 400, {
      error: 'invalid_username',
      message: 'Tên người chơi cần từ 2–32 ký tự (chữ, số, dấu cách, _ - .).',
    });
    return;
  }
  if (pin.length < 4 || pin.length > 24) {
    sendJson(res, 400, {
      error: 'invalid_pin',
      message: 'Mã PIN / mật khẩu cần từ 4–24 ký tự.',
    });
    return;
  }

  if (mode === 'register' && pin.length < 6) {
    sendJson(res, 400, { error: 'invalid_pin', message: 'Tài khoản mới cần mã PIN / mật khẩu từ 6 ký tự.' });
    return;
  }

  const usernameKey = normalizeUsernameKey(rawName);
  const ipKey = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local')
    .split(',')[0]
    .trim();
  const limitKey = `${usernameKey}:${ipKey}`;
  const useSupabase = storageMode === 'supabase';

  if (mode === 'register') {
    if (useSupabase) {
      const found = await dbFindLocalUserByUsername(usernameKey);
      if (!found.ok) {
        sendJson(res, 502, {
          error: 'db_error',
          message: 'Không kết nối được cơ sở dữ liệu Supabase. Hãy kiểm tra SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY và đã chạy file SQL tạo bảng chưa.',
        });
        return;
      }
      if (found.user) {
        sendJson(res, 409, {
          error: 'username_taken',
          message: 'Tên người chơi này đã tồn tại trên hệ thống. Hãy chuyển sang tab Đăng nhập.',
        });
        return;
      }
    } else {
      let alreadyExists = localUsers.has(usernameKey);
      if (!alreadyExists && suppliedAccountToken.startsWith('vmu_')) {
        const existingVault = openAccountToken(suppliedAccountToken);
        if (existingVault && existingVault.uk === usernameKey) {
          alreadyExists = true;
        }
      }
      if (alreadyExists) {
        sendJson(res, 409, {
          error: 'username_taken',
          message: 'Tên người chơi này đã tồn tại. Hãy chuyển sang tab Đăng nhập.',
        });
        return;
      }
    }

    const uid = `local_${crypto.createHash('sha256').update(usernameKey).digest('hex').slice(0, 16)}`;
    const salt = crypto.randomBytes(16).toString('base64url');
    const pinHash = hashPin(pin, salt);
    const record: LocalUserRecord = {
      uid,
      usernameKey,
      displayName: rawName,
      salt,
      pinHash,
      createdAt: new Date().toISOString(),
    };

    if (useSupabase) {
      const inserted = await dbInsertLocalUser(record);
      if (!inserted.ok) {
        if (inserted.conflict) {
          sendJson(res, 409, {
            error: 'username_taken',
            message: 'Tên người chơi này đã tồn tại trên hệ thống. Hãy chuyển sang tab Đăng nhập.',
          });
          return;
        }
        sendJson(res, 502, {
          error: 'db_error',
          message: 'Không lưu được tài khoản lên Supabase. Hãy kiểm tra cấu hình bảng local_users và khóa bí mật.',
        });
        return;
      }
    }

    while (localUsers.size >= MAX_LOCAL_USERS) {
      const first = localUsers.keys().next().value;
      if (!first) break;
      localUsers.delete(first);
    }
    localUsers.set(usernameKey, record);

    const email = makeLocalEmail(usernameKey);
    const nowSec = Math.floor(Date.now() / 1000);
    const sessionToken = signToken('vms', {
      uid: record.uid,
      email,
      name: record.displayName,
      exp: nowSec + LOCAL_SESSION_TTL_SEC,
    });
    const accountToken = useSupabase ? undefined : signAccountToken(record);

    sendJson(
      res,
      201,
      {
        sessionToken,
        accountToken,
        storageMode,
        storageStatus,
        expiresIn: LOCAL_SESSION_TTL_SEC,
        user: {
          uid: record.uid,
          displayName: record.displayName,
          email,
        },
      },
      { 'Set-Cookie': buildSessionCookieHeader(req, sessionToken, LOCAL_SESSION_TTL_SEC) }
    );
    return;
  }

  // mode === 'login'
  // 8 lần theo tên + IP, 32 lần theo tên (phòng đổi IP liên tục)
  const allowed =
    (await takeLoginAttempt(limitKey, MAX_FAILED_PIN_ATTEMPTS, useSupabase)) &&
    (await takeLoginAttempt(usernameKey, MAX_FAILED_PIN_ATTEMPTS * 4, useSupabase));
  if (!allowed) {
    sendJson(res, 429, {
      error: 'rate_limited',
      message: 'Thử sai quá nhiều lần. Vui lòng chờ 10 phút rồi thử lại.',
    });
    return;
  }

  let existing: LocalUserRecord | undefined;

  if (useSupabase) {
    const found = await dbFindLocalUserByUsername(usernameKey);
    if (!found.ok) {
      sendJson(res, 502, {
        error: 'db_error',
        message: 'Không kết nối được cơ sở dữ liệu Supabase lúc này. Vui lòng thử lại sau.',
      });
      return;
    }
    if (found.user) {
      existing = found.user;
      localUsers.set(usernameKey, existing);
    }
  } else {
    existing = localUsers.get(usernameKey);
    if (!existing && suppliedAccountToken.startsWith('vmu_')) {
      const verifiedVault = openAccountToken(suppliedAccountToken);
      if (
        verifiedVault &&
        verifiedVault.uk === usernameKey &&
        typeof verifiedVault.uid === 'string' &&
        typeof verifiedVault.salt === 'string' &&
        typeof verifiedVault.hash === 'string'
      ) {
        existing = {
          uid: verifiedVault.uid,
          usernameKey: verifiedVault.uk,
          displayName: String(verifiedVault.name || rawName).slice(0, 32),
          salt: verifiedVault.salt,
          pinHash: verifiedVault.hash,
          createdAt: String(verifiedVault.cat || new Date().toISOString()),
        };
        while (localUsers.size >= MAX_LOCAL_USERS) {
          const first = localUsers.keys().next().value;
          if (!first) break;
          localUsers.delete(first);
        }
        localUsers.set(usernameKey, existing);
      } else if (!verifiedVault) {
        sendJson(res, 401, {
          error: 'vault_key_changed',
          message: 'Khóa bảo mật máy chủ (MCP_OAUTH_SECRET) đã thay đổi nên thông tin đăng nhập cũ không còn khớp chữ ký. Khu vườn trên trình duyệt vẫn còn nguyên — hãy chọn "Tạo mới" để đặt lại tên & mã PIN.',
        });
        return;
      }
    }
  }

  if (!existing) {
    sendJson(res, 404, {
      error: 'user_not_found',
      message: useSupabase
        ? 'Không tìm thấy tên người chơi này trong cơ sở dữ liệu. Hãy kiểm tra lại chính tả hoặc chọn "Tạo mới".'
        : 'Không tìm thấy tài khoản này trên trình duyệt/phiên hiện tại. Hãy chọn "Tạo mới" để đăng ký lại tên & mã PIN (dữ liệu khu vườn vẫn được giữ nguyên trên máy).',
    });
    return;
  }

  const expectedHash = hashPin(pin, existing.salt);
  if (!safeTimingEqual(expectedHash, existing.pinHash)) {
    sendJson(res, 401, {
      error: 'wrong_pin',
      message: 'Mã PIN không chính xác.',
    });
    return;
  }

  for (const key of [limitKey, usernameKey]) {
    pinAttempts.delete(key);
    if (useSupabase) await dbClearLoginAttempts(key);
  }
  const email = makeLocalEmail(existing.usernameKey);
  const nowSec = Math.floor(Date.now() / 1000);
  const sessionToken = signToken('vms', {
    uid: existing.uid,
    email,
    name: existing.displayName,
    exp: nowSec + LOCAL_SESSION_TTL_SEC,
  });
  const accountToken = useSupabase ? undefined : signAccountToken(existing);

  sendJson(
    res,
    200,
    {
      sessionToken,
      accountToken,
      storageMode,
      storageStatus,
      expiresIn: LOCAL_SESSION_TTL_SEC,
      user: {
        uid: existing.uid,
        displayName: existing.displayName,
        email,
      },
    },
    { 'Set-Cookie': buildSessionCookieHeader(req, sessionToken, LOCAL_SESSION_TTL_SEC) }
  );
}

// --- Cloud Save / Load for Local (Tên + Mã PIN) Accounts backed by Supabase ---
export async function handleGardenSave(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!isSupabaseConfigured()) {
    sendJson(res, 503, {
      error: 'supabase_not_configured',
      message: 'Chưa cấu hình SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY trên máy chủ.',
    });
    return;
  }

  const authHeader = String(req.headers['authorization'] || '');
  const rawToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = rawToken.startsWith('vms_')
    ? verifyToken<{ uid: string; email: string; name: string }>(rawToken, 'vms')
    : null;

  if (!verified?.uid) {
    sendJson(res, 401, {
      error: 'unauthorized',
      message: 'Vui lòng đăng nhập tài khoản Tên + Mã PIN hợp lệ trước.',
    });
    return;
  }

  if (req.method === 'GET') {
    const loaded = await dbLoadGardenSave(verified.uid);
    if (!loaded.ok) {
      sendJson(res, 502, {
        error: 'db_error',
        message: 'Không tải được dữ liệu khu vườn từ Supabase.',
      });
      return;
    }
    sendJson(res, 200, {
      save: loaded.save
        ? {
            saveData: loaded.save.saveData,
            ownedCount: loaded.save.ownedCount,
            coin: loaded.save.coin,
            updatedAt: loaded.save.updatedAt,
          }
        : null,
    });
    return;
  }

  if (req.method === 'POST') {
    let body: Record<string, unknown> = {};
    try {
      const raw = await readRawBody(req, 192 * 1024);
      body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    } catch {
      sendJson(res, 400, {
        error: 'invalid_payload',
        message: 'Dữ liệu khu vườn gửi lên không hợp lệ hoặc vượt giới hạn.',
      });
      return;
    }
    const saveData = body['saveData'];
    if (!saveData || typeof saveData !== 'object' || Array.isArray(saveData)) {
      sendJson(res, 400, { error: 'invalid_save_data', message: 'Thiếu dữ liệu khu vườn.' });
      return;
    }
    const ownedCount = Number(body['ownedCount']) || 0;
    const coin = Number(body['coin']) || 0;
    const saved = await dbUpsertGardenSave({
      uid: verified.uid,
      saveData: saveData as Record<string, unknown>,
      ownedCount,
      coin,
    });
    if (!saved.ok) {
      sendJson(res, 502, {
        error: 'db_error',
        message: 'Không lưu được dữ liệu khu vườn lên Supabase.',
      });
      return;
    }
    sendJson(res, 200, { ok: true, updatedAt: saved.updatedAt });
    return;
  }

  sendJson(res, 405, { error: 'method_not_allowed' });
}

// --- HTTP Response & Body Helpers ---
function sendJson(res: ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  });
  res.end(payload);
}

function sendHtml(res: ServerResponse, status: number, html: string): void {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(html);
}

function setMcpCors(res: ServerResponse): void {
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept, Mcp-Session-Id');
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id, WWW-Authenticate');
}

export async function readRawBody(req: IncomingMessage, maxBytes = 256 * 1024): Promise<string> {
  // Support Express req.body if already parsed
  const maybeExpress = req as IncomingMessage & { body?: unknown };
  if (maybeExpress.body !== undefined) {
    if (typeof maybeExpress.body === 'string') return maybeExpress.body;
    return JSON.stringify(maybeExpress.body);
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function parseRequestParams(req: IncomingMessage): Promise<Record<string, string>> {
  const maybeExpress = req as IncomingMessage & { body?: unknown };
  const out: Record<string, string> = {};
  if (maybeExpress.body && typeof maybeExpress.body === 'object' && !Array.isArray(maybeExpress.body)) {
    for (const [k, v] of Object.entries(maybeExpress.body as Record<string, unknown>)) {
      if (v !== undefined && v !== null) out[k] = String(v);
    }
    return out;
  }
  const raw = await readRawBody(req);
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    params.forEach((v, k) => {
      out[k] = v;
    });
  } else if (raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        if (v !== undefined && v !== null) out[k] = String(v);
      }
    } catch {
      const params = new URLSearchParams(raw);
      params.forEach((v, k) => {
        out[k] = v;
      });
    }
  }
  return out;
}

// --- 1. OAuth Discovery Metadata (RFC 9728 & RFC 8414) ---
export function handleOAuthProtectedResource(res: ServerResponse): void {
  const base = getPublicBaseUrl();
  sendJson(res, 200, {
    resource: `${base}/mcp`,
    authorization_servers: [base],
    scopes_supported: SCOPES_SUPPORTED,
    bearer_methods_supported: ['header'],
    resource_name: 'Vườn Mầm MCP Server',
    resource_documentation: `${base}/`,
  });
}

export function handleOAuthAuthorizationServer(res: ServerResponse): void {
  const base = getPublicBaseUrl();
  sendJson(res, 200, {
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,
    scopes_supported: SCOPES_SUPPORTED,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
  });
}

// --- 2. Dynamic Client Registration (RFC 7591) ---
export async function handleOAuthRegister(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    setMcpCors(res);
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await readRawBody(req);
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    sendJson(res, 400, { error: 'invalid_client_metadata', error_description: 'Invalid JSON body' });
    return;
  }

  const rawUris = body['redirect_uris'];
  if (!Array.isArray(rawUris) || rawUris.length === 0 || rawUris.length > 10) {
    sendJson(res, 400, {
      error: 'invalid_redirect_uri',
      error_description: 'redirect_uris must be a non-empty array of valid https or localhost URIs',
    });
    return;
  }
  const cleanUris = rawUris.map((u) => String(u).trim());
  if (!cleanUris.every(isValidRedirectUri)) {
    sendJson(res, 400, {
      error: 'invalid_redirect_uri',
      error_description: 'One or more redirect_uris are invalid or insecure',
    });
    return;
  }

  const clientName = String(body['client_name'] || 'MCP Client').slice(0, 80);
  const nowSec = Math.floor(Date.now() / 1000);
  const clientId = signToken('vmc', {
    name: clientName,
    uris: cleanUris,
    iat: nowSec,
  });

  sendJson(res, 201, {
    client_id: clientId,
    client_id_issued_at: nowSec,
    client_name: clientName,
    redirect_uris: cleanUris,
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
    scope: SCOPES_SUPPORTED.join(' '),
  });
}

// --- 3. Consent Screen (GET /oauth/authorize) ---
function renderConsentPage(opts: {
  clientName: string;
  clientId: string;
  redirectUri: string;
  state: string;
  scope: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  error?: string;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const csrfToken = signToken('vmf', {
    cid: opts.clientId,
    uri: opts.redirectUri,
    st: opts.state,
    cc: opts.codeChallenge,
    ccm: opts.codeChallengeMethod,
    sc: opts.scope,
    exp: nowSec + 600,
  });

  const hasAdminPasscode = Boolean(process.env['MCP_ADMIN_PASSCODE']?.trim());
  const errBanner = opts.error
    ? `<div style="background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;border-radius:10px;padding:10px 12px;font-size:13px;font-weight:600;margin-bottom:14px;">${escapeHtml(opts.error)}</div>`
    : '';

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Cấp quyền MCP — Vườn Mầm</title>
  <style>
    body{margin:0;background:#f4ecdb;color:#2e241b;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:16px;}
    .card{width:100%;max-width:460px;background:#fcf6ea;border:4px solid #6d4526;border-radius:20px;box-shadow:0 8px 0 #4a2d17;padding:24px;}
    h1{margin:0 0 6px;font-size:24px;color:#2f7d46;}
    .sub{margin:0 0 16px;font-size:13px;color:#6c5c49;line-height:1.5;}
    .box{background:#f3e8d2;border:1px solid #d9c9ad;border-radius:12px;padding:12px 14px;font-size:13px;margin-bottom:16px;}
    .box ul{margin:6px 0 0;padding-left:18px;color:#4f3e2d;line-height:1.5;}
    label{display:block;font-size:12px;font-weight:700;margin-bottom:6px;color:#4f3e2d;}
    input[type="text"],input[type="password"]{width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #c9b696;border-radius:10px;background:#fff;font-size:13px;margin-bottom:12px;}
    .btn{width:100%;padding:11px 14px;border:0;border-radius:12px;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:8px;}
    .btn-primary{background:#2f7d46;color:#fff;box-shadow:0 3px 0 #1f5a31;}
    .btn-secondary{background:#e7d9be;color:#2e241b;border:1px solid #cbb796;}
    .btn-deny{background:transparent;color:#7f1d1d;font-size:13px;margin-top:4px;}
    .meta{font-size:11px;color:#7b6a55;word-break:break-all;margin-top:10px;}
  </style>
</head>
<body>
  <div class="card">
    <h1>Vườn Mầm · MCP OAuth</h1>
    <p class="sub">Ứng dụng <strong>${escapeHtml(opts.clientName)}</strong> (ChatGPT / Claude) muốn kết nối tới máy chủ MCP của Vườn Mầm.</p>
    ${errBanner}
    <div class="box">
      <strong>Quyền được yêu cầu:</strong>
      <ul>
        <li><strong>catalog:read:</strong> Tra cứu 300 loài cây, sâu bệnh, sinh vật hỗ trợ, công thức NPK, 30 công thức lai giống, 8 gen, thành tựu và dự báo thời tiết.</li>
        <li><strong>garden:read:</strong> Đọc toàn bộ giao diện web và trạng thái luống đất, sâu bệnh, sinh vật hỗ trợ, auto tưới (&lt;30% → &gt;90%) cá nhân của bạn (chỉ bật khi nhập mã liên kết từ trong game).</li>
      </ul>
    </div>
    <form method="POST" action="/oauth/authorize/approve">
      <input type="hidden" name="csrf" value="${escapeHtml(csrfToken)}" />
      <label for="link_code">Mã liên kết tài khoản cá nhân (tùy chọn, lấy trong Tài khoản → Kết nối MCP):</label>
      <input id="link_code" name="link_code" type="text" placeholder="vml_..." autocomplete="off" />
      ${
        hasAdminPasscode
          ? `<label for="passcode">Hoặc mã quản trị máy chủ (MCP_ADMIN_PASSCODE):</label>
             <input id="passcode" name="passcode" type="password" placeholder="Nhập passcode..." autocomplete="off" />`
          : ''
      }
      <button type="submit" name="decision" value="approve_garden" class="btn btn-primary">
        Cho phép (Cẩm nang + Vườn cá nhân)
      </button>
      <button type="submit" name="decision" value="approve_catalog" class="btn btn-secondary">
        Chỉ cho phép tra cứu Cẩm nang (công khai)
      </button>
      <button type="submit" name="decision" value="deny" class="btn btn-deny">
        Từ chối kết nối
      </button>
    </form>
    <div class="meta">Redirect URI: ${escapeHtml(opts.redirectUri)}</div>
  </div>
</body>
</html>`;
}

export function handleOAuthAuthorize(req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url || '/', getPublicBaseUrl());
  const clientId = url.searchParams.get('client_id') || '';
  const redirectUri = url.searchParams.get('redirect_uri') || '';
  const responseType = url.searchParams.get('response_type') || 'code';
  const state = url.searchParams.get('state') || '';
  const scope = normalizeScope(url.searchParams.get('scope') || undefined);
  const codeChallenge = url.searchParams.get('code_challenge') || '';
  const codeChallengeMethod = url.searchParams.get('code_challenge_method') || '';

  if (responseType !== 'code') {
    sendHtml(res, 400, '<h1>Unsupported response_type</h1><p>Only authorization code flow is supported.</p>');
    return;
  }

  const client = resolveClient(clientId);
  if (!client.valid) {
    sendHtml(res, 400, '<h1>Invalid client_id</h1><p>Register via POST /oauth/register or configure MCP_OAUTH_CLIENT_ID.</p>');
    return;
  }
  if (!isValidRedirectUri(redirectUri)) {
    sendHtml(res, 400, '<h1>Invalid redirect_uri</h1>');
    return;
  }
  if (client.allowedUris && !client.allowedUris.includes(redirectUri)) {
    sendHtml(res, 400, '<h1>redirect_uri does not match registered client</h1>');
    return;
  }
  if (!codeChallenge || codeChallengeMethod !== 'S256') {
    sendHtml(res, 400, '<h1>PKCE S256 required</h1><p>OAuth 2.1 requires code_challenge with code_challenge_method=S256.</p>');
    return;
  }

  sendHtml(
    res,
    200,
    renderConsentPage({
      clientName: client.name,
      clientId,
      redirectUri,
      state,
      scope,
      codeChallenge,
      codeChallengeMethod,
    })
  );
}

// --- 4. Consent Form Approval (POST /oauth/authorize/approve) ---
export async function handleOAuthApprove(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }
  const params = await parseRequestParams(req);
  const csrfPayload = verifyToken<{
    cid: string;
    uri: string;
    st: string;
    cc: string;
    ccm: string;
    sc: string;
  }>(params['csrf'], 'vmf');

  if (!csrfPayload) {
    sendHtml(res, 400, '<h1>Phiên xác thực đã hết hạn</h1><p>Vui lòng thử kết nối lại từ ChatGPT hoặc Claude.</p>');
    return;
  }

  const client = resolveClient(csrfPayload.cid);
  if (!client.valid || !isValidRedirectUri(csrfPayload.uri)) {
    sendHtml(res, 400, '<h1>Invalid client or redirect URI</h1>');
    return;
  }

  const decision = params['decision'] || 'deny';
  const redirectTarget = new URL(csrfPayload.uri);

  if (decision === 'deny') {
    redirectTarget.searchParams.set('error', 'access_denied');
    if (csrfPayload.st) redirectTarget.searchParams.set('state', csrfPayload.st);
    res.writeHead(302, { Location: redirectTarget.toString() });
    res.end();
    return;
  }

  let grantedScope = 'catalog:read';
  let uid = '';
  let email = '';
  let displayName = '';

  if (decision === 'approve_garden') {
    const linkCode = (params['link_code'] || '').trim();
    const passcode = (params['passcode'] || '').trim();
    const adminPass = process.env['MCP_ADMIN_PASSCODE']?.trim();

    if (linkCode) {
      const parsed = verifyToken<{ uid: string; email: string; name: string }>(linkCode, 'vml');
      if (!parsed?.uid) {
        sendHtml(
          res,
          400,
          renderConsentPage({
            clientName: client.name,
            clientId: csrfPayload.cid,
            redirectUri: csrfPayload.uri,
            state: csrfPayload.st,
            scope: csrfPayload.sc,
            codeChallenge: csrfPayload.cc,
            codeChallengeMethod: csrfPayload.ccm,
            error: 'Mã liên kết không hợp lệ hoặc đã hết hạn (15 phút). Hãy tạo mã mới trong game.',
          })
        );
        return;
      }
      uid = parsed.uid;
      email = parsed.email;
      displayName = parsed.name;
      grantedScope = 'catalog:read garden:read';
    } else if (passcode && adminPass && safeTimingEqual(passcode, adminPass)) {
      uid = 'admin';
      email = 'admin@vuonmam.local';
      displayName = 'Quản trị viên';
      grantedScope = 'catalog:read garden:read';
    } else {
      sendHtml(
        res,
        400,
        renderConsentPage({
          clientName: client.name,
          clientId: csrfPayload.cid,
          redirectUri: csrfPayload.uri,
          state: csrfPayload.st,
          scope: csrfPayload.sc,
          codeChallenge: csrfPayload.cc,
          codeChallengeMethod: csrfPayload.ccm,
          error: 'Để cấp quyền đọc vườn cá nhân, hãy dán mã liên kết (vml_...) từ Tài khoản trong game, hoặc chọn nút "Chỉ cho phép tra cứu Cẩm nang".',
        })
      );
      return;
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const authCode = signToken('vmcode', {
    jti: crypto.randomBytes(16).toString('hex'),
    cid: csrfPayload.cid,
    uri: csrfPayload.uri,
    cc: csrfPayload.cc,
    ccm: csrfPayload.ccm,
    sc: grantedScope,
    uid,
    email,
    name: displayName,
    exp: nowSec + AUTH_CODE_TTL_SEC,
  });

  redirectTarget.searchParams.set('code', authCode);
  if (csrfPayload.st) redirectTarget.searchParams.set('state', csrfPayload.st);
  res.writeHead(302, { Location: redirectTarget.toString() });
  res.end();
}

// --- 5. Token Exchange Endpoint (POST /oauth/token) ---
export async function handleOAuthToken(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    setMcpCors(res);
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  const params = await parseRequestParams(req);
  const grantType = params['grant_type'] || '';
  let clientId = params['client_id'] || '';
  let clientSecret = params['client_secret'];

  // Support HTTP Basic client auth
  const authHeader = String(req.headers['authorization'] || '');
  if (authHeader.startsWith('Basic ')) {
    try {
      const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8');
      const idx = decoded.indexOf(':');
      if (idx >= 0) {
        clientId = clientId || decodeURIComponent(decoded.slice(0, idx));
        clientSecret = clientSecret || decodeURIComponent(decoded.slice(idx + 1));
      }
    } catch {
      // Ignore malformed basic auth
    }
  }

  if (grantType === 'authorization_code') {
    const code = params['code'] || '';
    const redirectUri = params['redirect_uri'] || '';
    const codeVerifier = params['code_verifier'] || '';

    const payload = verifyToken<{
      jti: string;
      cid: string;
      uri: string;
      cc: string;
      ccm: string;
      sc: string;
      uid: string;
      email: string;
      name: string;
      exp: number;
    }>(code, 'vmcode');

    if (!payload) {
      sendJson(res, 400, { error: 'invalid_grant', error_description: 'Invalid or expired authorization code' });
      return;
    }
    if (clientId && !safeTimingEqual(clientId, payload.cid)) {
      sendJson(res, 400, { error: 'invalid_client', error_description: 'client_id mismatch' });
      return;
    }
    if (!verifyStaticClientSecret(payload.cid, clientSecret)) {
      sendJson(res, 401, { error: 'invalid_client', error_description: 'Invalid client_secret' });
      return;
    }
    if (redirectUri && redirectUri !== payload.uri) {
      sendJson(res, 400, { error: 'invalid_grant', error_description: 'redirect_uri mismatch' });
      return;
    }
    if (!codeVerifier || payload.ccm !== 'S256') {
      sendJson(res, 400, { error: 'invalid_grant', error_description: 'PKCE code_verifier required' });
      return;
    }
    const computedChallenge = sha256B64url(codeVerifier);
    if (!safeTimingEqual(computedChallenge, payload.cc)) {
      sendJson(res, 400, { error: 'invalid_grant', error_description: 'Invalid PKCE code_verifier' });
      return;
    }
    if (!markAuthCodeUsed(payload.jti, payload.exp)) {
      sendJson(res, 400, { error: 'invalid_grant', error_description: 'Authorization code already used' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const accessToken = signToken('vma', {
      cid: payload.cid,
      sc: payload.sc,
      uid: payload.uid,
      email: payload.email,
      name: payload.name,
      exp: nowSec + ACCESS_TOKEN_TTL_SEC,
    });
    const refreshToken = signToken('vmr', {
      cid: payload.cid,
      sc: payload.sc,
      uid: payload.uid,
      email: payload.email,
      name: payload.name,
      exp: nowSec + REFRESH_TOKEN_TTL_SEC,
    });

    sendJson(res, 200, {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SEC,
      refresh_token: refreshToken,
      scope: payload.sc,
    });
    return;
  }

  if (grantType === 'refresh_token') {
    const refresh = params['refresh_token'] || '';
    const payload = verifyToken<{
      cid: string;
      sc: string;
      uid: string;
      email: string;
      name: string;
    }>(refresh, 'vmr');

    if (!payload) {
      sendJson(res, 400, { error: 'invalid_grant', error_description: 'Invalid or expired refresh_token' });
      return;
    }
    if (!verifyStaticClientSecret(payload.cid, clientSecret)) {
      sendJson(res, 401, { error: 'invalid_client', error_description: 'Invalid client_secret' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const accessToken = signToken('vma', {
      cid: payload.cid,
      sc: payload.sc,
      uid: payload.uid,
      email: payload.email,
      name: payload.name,
      exp: nowSec + ACCESS_TOKEN_TTL_SEC,
    });
    sendJson(res, 200, {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SEC,
      refresh_token: refresh,
      scope: payload.sc,
    });
    return;
  }

  sendJson(res, 400, { error: 'unsupported_grant_type' });
}

export function handleOAuthRevoke(res: ServerResponse): void {
  sendJson(res, 200, { revoked: true });
}

// --- 6. Mint short-lived Link Code for Signed-In Game Users ---
export async function handleCreateLinkToken(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }
  const authHeader = String(req.headers['authorization'] || '');
  const rawToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = await verifyAnyAuthToken(rawToken);
  if (!verified) {
    const isLocalToken = rawToken.startsWith('vms_');
    const missingEnvOnVercel = Boolean(process.env['VERCEL']) && !process.env['MCP_OAUTH_SECRET']?.trim();
    const message = isLocalToken
      ? missingEnvOnVercel
        ? 'Phiên đăng nhập nội bộ không khớp vì máy chủ Vercel vừa đổi instance và chưa đặt MCP_OAUTH_SECRET (≥ 32 ký tự). Hãy Đăng xuất rồi đăng nhập lại, hoặc cấu hình MCP_OAUTH_SECRET trên Vercel.'
        : 'Phiên đăng nhập nội bộ đã hết hạn hoặc máy chủ vừa khởi động lại. Hãy bấm Đăng xuất rồi đăng nhập lại.'
      : 'Vui lòng đăng nhập tài khoản (Tên + mã PIN hoặc Google) trong Vườn Mầm trước.';
    sendJson(res, 401, { error: 'unauthorized', message });
    return;
  }

  try {
    const raw = await readRawBody(req);
    const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    if (body['snapshot'] && typeof body['snapshot'] === 'object') {
      const snap = body['snapshot'] as Record<string, unknown>;
      while (gardenSnapshots.size >= MAX_SNAPSHOTS) {
        const first = gardenSnapshots.keys().next().value;
        if (!first) break;
        gardenSnapshots.delete(first);
      }
      let safeUiSnapshot: Record<string, unknown> | undefined;
      if (body['uiSnapshot'] && typeof body['uiSnapshot'] === 'object' && !Array.isArray(body['uiSnapshot'])) {
        const serialized = JSON.stringify(body['uiSnapshot']);
        if (serialized.length <= 120 * 1024) {
          safeUiSnapshot = body['uiSnapshot'] as Record<string, unknown>;
        }
      }
      const snapshotRecord: GardenSnapshot = {
        uid: verified.uid,
        email: verified.email,
        displayName: verified.displayName,
        coin: Number(snap['coin']) || 0,
        water: Number(snap['water']) || 0,
        tk: Number(snap['tk']) || 0,
        essence: Number(snap['essence']) || 0,
        ownedCount: Number(snap['ownedCount']) || 0,
        activePlots: Number(snap['activePlots']) || 0,
        totalPlots: Number(snap['totalPlots']) || 0,
        afkEnabled: Boolean(snap['afkEnabled']),
        day: Number(snap['day']) || 0,
        streak: Number(snap['streak']) || 0,
        uiSnapshot: safeUiSnapshot,
        updatedAt: new Date().toISOString(),
      };
      gardenSnapshots.set(verified.uid, snapshotRecord);
      if (isSupabaseConfigured()) {
        await dbUpsertGardenSnapshot(snapshotRecord);
      }
    }
  } catch {
    // Snapshot is optional
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const linkCode = signToken('vml', {
    uid: verified.uid,
    email: verified.email,
    name: verified.displayName,
    exp: nowSec + LINK_CODE_TTL_SEC,
  });

  sendJson(res, 200, {
    linkCode,
    expiresIn: LINK_CODE_TTL_SEC,
    email: verified.email,
  });
}

// --- 7. MCP Tools Definitions & Execution ---
const MCP_TOOLS = [
  {
    name: 'list_plants',
    description: 'Liệt kê và lọc 300 loài cây trong game Vườn Mầm theo cấp độ hiếm (0: Thường → 6: Vĩnh Hằng) hoặc từ khóa tên cây.',
    inputSchema: {
      type: 'object',
      properties: {
        tier: { type: 'integer', minimum: 0, maximum: 6, description: 'Cấp độ hiếm (0..6)' },
        query: { type: 'string', description: 'Từ khóa tìm theo tên cây' },
        limit: { type: 'integer', minimum: 1, maximum: 300, description: 'Số lượng kết quả tối đa (mặc định 20)' },
      },
    },
  },
  {
    name: 'get_plant_guide',
    description: 'Xem hướng dẫn chăm sóc chi tiết cho một loài cây: số ngày lớn, nhu cầu nước, công thức phân NPK, giá bán và tỉ lệ gacha.',
    inputSchema: {
      type: 'object',
      properties: {
        plant: { type: 'string', description: 'ID hoặc tên tiếng Việt của loài cây (ví dụ: raumuong, Sen vàng, Cà chua)' },
      },
      required: ['plant'],
    },
  },
  {
    name: 'search_breed_recipes',
    description: 'Tìm trong 30 công thức lai giống của Phòng di truyền theo tên bố/mẹ hoặc cây kết quả.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Từ khóa tìm theo tên cây bố mẹ hoặc kết quả' },
      },
    },
  },
  {
    name: 'list_traits',
    description: 'Liệt kê 8 đặc tính di truyền gen (4 gen trội, 4 gen lặn) và hiệu ứng tăng theo cấp.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_achievements',
    description: 'Xem danh sách 66 thành tựu tự nâng độ khó theo nhóm (Vườn, Gacha, Gen, Kinh tế, Nhiệm vụ, Tiến hoá).',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['Vườn', 'Gacha', 'Gen', 'Kinh tế', 'Nhiệm vụ'] },
      },
    },
  },
  {
    name: 'get_weather_forecast',
    description: 'Lấy thời tiết hiện tại trong game Vườn Mầm và dự báo 24 giờ tới (mỗi khung 6 giờ).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_my_garden',
    description: 'Đọc tóm tắt khu vườn cá nhân của tài khoản đã liên kết (xu, nước, vé quay, số loài cây, trạng thái AFK). Yêu cầu scope garden:read.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_threats',
    description: 'Liệt kê 6 mối đe doạ sâu bệnh và dịch bệnh trong luống đất cùng chi phí xử lý và thiên địch khắc chế.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_helpers',
    description: 'Liệt kê 7 loài sinh vật hỗ trợ (giun đất, chim sẻ, bọ rùa, ong mật, bướm phấn, ếch xanh, cú mèo), hiệu ứng tăng tốc lớn, giữ ẩm và sâu bệnh khắc chế.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'read_full_ui',
    description: 'Đọc toàn bộ cấu trúc và trạng thái giao diện web Vườn Mầm (mọi màn hình, điều hướng, thời tiết, luống đất, sâu bệnh, sinh vật hỗ trợ, auto tưới <30% -> >90%, tiến trình). Yêu cầu scope garden:read.',
    inputSchema: { type: 'object', properties: {} },
  },
];

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  authCtx: { sc: string; uid: string; email: string; name: string }
): Promise<{ content: Array<{ type: 'text'; text: string }>; isError?: boolean }> {
  const scopes = authCtx.sc.split(/\s+/);

  if (name === 'list_plants') {
    const tierFilter = typeof args['tier'] === 'number' ? args['tier'] : null;
    const query = typeof args['query'] === 'string' ? args['query'].trim().toLowerCase() : '';
    const limit = typeof args['limit'] === 'number' ? Math.max(1, Math.min(300, args['limit'])) : 20;

    const list = PLANT_IDS.filter((id) => {
      const def = PLANTS[id];
      if (tierFilter !== null && def.tier !== tierFilter) return false;
      if (query && !def.n.toLowerCase().includes(query) && !id.includes(query)) return false;
      return true;
    })
      .slice(0, limit)
      .map((id) => {
        const def = PLANTS[id];
        return {
          id,
          name: def.n,
          tier: TIERS[def.tier].name,
          tierIndex: def.tier,
          daysToGrow: def.days,
          waterRate: def.water,
          npk: formatRecipe(def.mix),
          baseSellPrice: TIERS[def.tier].basePrice,
        };
      });

    return {
      content: [{ type: 'text', text: JSON.stringify({ totalMatches: list.length, totalPlants: PLANT_IDS.length, plants: list }, null, 2) }],
    };
  }

  if (name === 'get_plant_guide') {
    const q = String(args['plant'] || '').trim().toLowerCase();
    const matchedId =
      PLANT_IDS.find((id) => id.toLowerCase() === q) ||
      PLANT_IDS.find((id) => PLANTS[id].n.toLowerCase() === q) ||
      PLANT_IDS.find((id) => PLANTS[id].n.toLowerCase().includes(q) || id.includes(q));

    if (!matchedId) {
      return { isError: true, content: [{ type: 'text', text: `Không tìm thấy loài cây khớp với "${q}".` }] };
    }
    const def = PLANTS[matchedId];
    const tier = TIERS[def.tier];
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              id: matchedId,
              name: def.n,
              tier: tier.name,
              gachaTierRate: `${tier.rate}%`,
              daysToGrow: def.days,
              waterLossMultiplier: def.water,
              npkFormula: MATERIAL_KEYS.map((k) => `${MATERIALS[k].name}: ${def.mix[k]}`).join(', '),
              baseSellPrice: tier.basePrice,
              tip: def.tip,
              careBooks: CARE_BOOKS.map((b) => ({ title: b.title, price: b.price })),
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'search_breed_recipes') {
    const q = typeof args['query'] === 'string' ? args['query'].trim().toLowerCase() : '';
    const matches = BREED_RECIPES.filter((r) => {
      if (!q) return true;
      return (
        PLANTS[r.parentA].n.toLowerCase().includes(q) ||
        PLANTS[r.parentB].n.toLowerCase().includes(q) ||
        PLANTS[r.resultId].n.toLowerCase().includes(q) ||
        r.parentA.includes(q) ||
        r.parentB.includes(q) ||
        r.resultId.includes(q)
      );
    }).map((r) => ({
      parentA: PLANTS[r.parentA].n,
      parentB: PLANTS[r.parentB].n,
      result: PLANTS[r.resultId].n,
      resultTier: TIERS[PLANTS[r.resultId].tier].name,
      hint: r.hint,
    }));

    return {
      content: [{ type: 'text', text: JSON.stringify({ totalRecipes: BREED_RECIPES.length, matches }, null, 2) }],
    };
  }

  if (name === 'list_traits') {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              totalTraits: TRAITS.length,
              traits: TRAITS.map((t) => ({
                code: t.code,
                name: t.name,
                geneType: t.geneType,
                effectPerLevel: t.effectPerLevel,
                summary: t.summary,
              })),
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'list_achievements') {
    const cat = typeof args['category'] === 'string' ? args['category'] : '';
    const list = ACHIEVEMENTS.filter((a) => !cat || a.category === cat).map((a) => ({
      id: a.id,
      category: a.category,
      title: a.title,
      baseTarget: `${a.baseTarget} ${a.unit}`,
      stepGrowth: a.stepGrowth,
      rewardBase: a.rewardBase,
    }));
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              totalAchievements: ACHIEVEMENTS.length,
              weeklyQuestsCount: WEEKLY_QUESTS.length,
              achievements: list,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'get_weather_forecast') {
    const nowT = localGameHour();
    const cur = getWeatherAt(nowT);
    const forecast = getWeatherForecast(nowT).map((f) => ({
      time: f.hourLabel,
      weather: WEATHER_INFO[f.weather].name,
      dryMultiplier: WEATHER_INFO[f.weather].dryMult,
    }));
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ currentHour: Math.floor(((nowT % 24) + 24) % 24), currentWeather: WEATHER_INFO[cur].name, forecast }, null, 2),
        },
      ],
    };
  }

  if (name === 'get_my_garden') {
    if (!scopes.includes('garden:read') || !authCtx.uid) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Phiên kết nối hiện chỉ có quyền catalog:read. Hãy cấp quyền bằng mã liên kết (vml_...) từ mục Tài khoản trong Vườn Mầm để đọc khu vườn cá nhân.',
          },
        ],
      };
    }
    let snap = gardenSnapshots.get(authCtx.uid);
    if (!snap && isSupabaseConfigured()) {
      const dbRes = await dbGetGardenSnapshot(authCtx.uid);
      if (dbRes.ok && dbRes.snapshot) {
        snap = dbRes.snapshot;
        gardenSnapshots.set(authCtx.uid, snap);
      }
    }
    if (!snap) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                account: { email: authCtx.email, displayName: authCtx.name },
                note: 'Đã xác thực tài khoản nhưng chưa có bản tóm tắt vườn mới nhất trong bộ nhớ máy chủ. Hãy bấm "Tạo mã liên kết MCP" trong Vườn Mầm để gửi bản tóm tắt mới nhất.',
              },
              null,
              2
            ),
          },
        ],
      };
    }
    return {
      content: [{ type: 'text', text: JSON.stringify(snap, null, 2) }],
    };
  }

  if (name === 'list_threats') {
    const threats = THREAT_KEYS.map((key) => {
      const t = THREATS[key];
      return {
        key,
        name: t.name,
        kind: t.kind,
        description: t.desc,
        healthDrainPerHour: t.healthDrainPerHour,
        growthPenaltyPct: Math.round((1 - t.growthPenalty) * 100),
        cureCostCoin: t.cureCostCoin,
        counterHelpers: t.counterHelpers.map((h) => HELPERS[h].name),
      };
    });
    return {
      content: [{ type: 'text', text: JSON.stringify({ totalThreats: threats.length, threats }, null, 2) }],
    };
  }

  if (name === 'list_helpers') {
    const helpers = HELPER_KEYS.map((key) => {
      const h = HELPERS[key];
      return {
        key,
        name: h.name,
        description: h.desc,
        baseCostCoin: h.costCoin,
        maxCount: h.maxCount,
        growthBonusPct: h.growthBonusPct,
        moistSavePct: h.moistSavePct,
        counters: h.counters.map((t) => THREATS[t].name),
      };
    });
    return {
      content: [{ type: 'text', text: JSON.stringify({ totalHelpers: helpers.length, helpers }, null, 2) }],
    };
  }

  if (name === 'read_full_ui') {
    if (!scopes.includes('garden:read') || !authCtx.uid) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Công cụ read_full_ui yêu cầu quyền garden:read. Hãy đăng nhập (Tên + mã PIN hoặc Google) trong Vườn Mầm, bấm "Đồng bộ toàn bộ giao diện & tạo mã liên kết" rồi cấp quyền OAuth.',
          },
        ],
      };
    }

    const staticUiMap = {
      appName: 'Vườn Mầm',
      plantingMedium: 'soil_bed (trồng trực tiếp trên luống đất)',
      totalPlants: PLANT_IDS.length,
      totalThreats: THREAT_KEYS.length,
      totalHelpers: HELPER_KEYS.length,
      totalBreedRecipes: BREED_RECIPES.length,
      totalTraits: TRAITS.length,
      totalAchievements: ACHIEVEMENTS.length,
      autoWaterRule: 'Bật tự tưới khi độ ẩm < 30%, ngừng tưới khi độ ẩm > 90%',
      screens: [
        'home (Trang chủ)',
        'garden (Khu vườn - luống đất, sâu bệnh, sinh vật hỗ trợ, AFK)',
        'seeds (Chọn giống gieo xuống luống đất)',
        'plant (Chăm sóc từng luống đất)',
        'gacha (Quay thẻ 300 loài cây)',
        'book (Sổ cây, nâng Level 100 & 8 gen di truyền)',
        'battle (Chinh chiến - đội hình 3 thẻ, 7 hệ khắc chế, nâng cấp 4 kĩ năng & 200 ải)',
        'gene (Phòng lai giống 30 công thức ẩn)',
        'market (Chợ quê & sạp sách chăm cây)',
        'shop (Cửa hàng trao đổi)',
        'task (Lịch điểm danh 30 ngày, nhiệm vụ ngày/tuần & thành tựu)',
        'mix (Ủ phân NPK)',
        'guide (Sách hướng dẫn chăm sóc cây)',
        'puzzle (Giải đố & Mẹo)',
        'help (Hướng dẫn, cài đặt & MCP OAuth)',
      ],
    };

    let snap = gardenSnapshots.get(authCtx.uid);
    if (!snap?.uiSnapshot && isSupabaseConfigured()) {
      const dbRes = await dbGetGardenSnapshot(authCtx.uid);
      if (dbRes.ok && dbRes.snapshot) {
        snap = dbRes.snapshot;
        gardenSnapshots.set(authCtx.uid, snap);
      }
    }
    if (!snap?.uiSnapshot) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                staticUiMap,
                account: { email: authCtx.email, displayName: authCtx.name },
                note: 'Chưa có ảnh chụp giao diện thời gian thực trong bộ nhớ máy chủ. Hãy bấm "Đồng bộ toàn bộ giao diện & tạo mã liên kết" trong mục Hướng dẫn hoặc Tài khoản của Vườn Mầm để AI đọc trạng thái màn hình mới nhất.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              account: { email: authCtx.email, displayName: authCtx.name },
              syncedAt: snap.updatedAt,
              staticUiMap,
              liveUiState: snap.uiSnapshot,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
}

// --- 8. Main Streamable HTTP MCP Handler (/mcp) ---
export async function handleMcpRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  setMcpCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const base = getPublicBaseUrl();
  const authHeader = String(req.headers['authorization'] || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = verifyToken<{ cid: string; sc: string; uid: string; email: string; name: string }>(
    bearer,
    'vma'
  );

  if (!verified) {
    sendJson(
      res,
      401,
      { error: 'unauthorized', error_description: 'Valid OAuth 2.1 Bearer access token required' },
      {
        'WWW-Authenticate': `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource", scope="catalog:read garden:read"`,
      }
    );
    return;
  }

  if (req.method === 'GET') {
    sendJson(res, 200, {
      name: 'vuon-mam-mcp',
      version: '1.0.0',
      transport: 'streamable-http',
      scope: verified.sc,
      tools: MCP_TOOLS.map((t) => t.name),
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    const raw = await readRawBody(req);
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    sendJson(res, 400, {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error' },
    });
    return;
  }

  const id = body['id'] ?? null;
  const method = String(body['method'] || '');
  const params = (body['params'] && typeof body['params'] === 'object' ? body['params'] : {}) as Record<string, unknown>;

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    res.writeHead(202);
    res.end();
    return;
  }

  if (method === 'initialize') {
    sendJson(res, 200, {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: String(params['protocolVersion'] || '2025-03-26'),
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'vuon-mam-mcp', version: '1.0.0' },
        instructions: 'Máy chủ MCP chính thức của game Vườn Mầm — hỗ trợ tra cứu 300 loài cây trên luống đất, 6 sâu bệnh/dịch bệnh, 7 sinh vật hỗ trợ, auto tưới thông minh (<30% bật -> >90% ngừng), công thức NPK, 30 công thức lai giống, 8 gen, nâng Level 100, lịch điểm danh 30 ngày, dự báo thời tiết và đọc toàn bộ giao diện web (read_full_ui).',
      },
    });
    return;
  }

  if (method === 'ping') {
    sendJson(res, 200, { jsonrpc: '2.0', id, result: {} });
    return;
  }

  if (method === 'tools/list') {
    sendJson(res, 200, { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    const toolName = String(params['name'] || '');
    const toolArgs = (params['arguments'] && typeof params['arguments'] === 'object'
      ? params['arguments']
      : {}) as Record<string, unknown>;
    const toolResult = await executeTool(toolName, toolArgs, verified);
    sendJson(res, 200, { jsonrpc: '2.0', id, result: toolResult });
    return;
  }

  sendJson(res, 200, {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}
