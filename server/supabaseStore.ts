// Lightweight server-side Supabase PostgREST helper (zero extra npm dependencies).
// Runs exclusively on the server using SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.

export interface DbLocalUserRecord {
  uid: string;
  usernameKey: string;
  displayName: string;
  salt: string;
  pinHash: string;
  createdAt: string;
}

export interface DbGardenSaveRecord {
  uid: string;
  saveData: Record<string, unknown>;
  ownedCount: number;
  coin: number;
  updatedAt: string;
}

export interface DbGardenSnapshotRecord {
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

export type SupabaseConfigStatus = 'ok' | 'missing_url' | 'missing_key' | 'invalid_url';

function cleanEnvValue(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const rawUrl = cleanEnvValue(process.env['SUPABASE_URL']);
  const rawKey = cleanEnvValue(
    process.env['SUPABASE_SERVICE_ROLE_KEY'] || process.env['SUPABASE_SECRET_KEY']
  );
  if (!rawUrl || !rawKey) return null;
  try {
    const parsed = new URL(rawUrl);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocalHttp) return null;
    if (!parsed.hostname) return null;
    // Always normalize to origin so values copied from Data API (e.g. .../rest/v1) still work
    return { url: parsed.origin, key: rawKey };
  } catch {
    return null;
  }
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const rawUrl = cleanEnvValue(process.env['SUPABASE_URL']);
  const rawKey = cleanEnvValue(
    process.env['SUPABASE_SERVICE_ROLE_KEY'] || process.env['SUPABASE_SECRET_KEY']
  );
  if (!rawUrl) return 'missing_url';
  if (!rawKey) return 'missing_key';
  return getSupabaseConfig() ? 'ok' : 'invalid_url';
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseConfig());
}

function buildHeaders(key: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
    'Content-Type': 'application/json',
    ...(extra || {}),
  };
  // Supabase secret keys (sb_secret_...) are passed via apikey only; legacy JWT service_role keys also use Bearer
  if (!key.startsWith('sb_secret_')) {
    headers['Authorization'] = `Bearer ${key}`;
  }
  return headers;
}

async function supabaseRequest<T>(
  pathAndQuery: string,
  init: { method: string; body?: unknown; headers?: Record<string, string> }
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { ok: false, status: 503, data: null, error: 'supabase_not_configured' };
  }
  try {
    const resp = await fetch(`${cfg.url}/rest/v1/${pathAndQuery}`, {
      method: init.method,
      headers: buildHeaders(cfg.key, init.headers),
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
    const text = await resp.text();
    let parsed: T | null = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as T;
      } catch {
        parsed = null;
      }
    }
    if (!resp.ok) {
      return {
        ok: false,
        status: resp.status,
        data: null,
        error: text.slice(0, 240) || `HTTP ${resp.status}`,
      };
    }
    return { ok: true, status: resp.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function dbFindLocalUserByUsername(
  usernameKey: string
): Promise<{ ok: boolean; user: DbLocalUserRecord | null; error?: string }> {
  const query = `local_users?select=uid,username_key,display_name,salt,pin_hash,created_at&username_key=eq.${encodeURIComponent(usernameKey)}&limit=1`;
  const res = await supabaseRequest<
    Array<{
      uid: string;
      username_key: string;
      display_name: string;
      salt: string;
      pin_hash: string;
      created_at: string;
    }>
  >(query, { method: 'GET' });
  if (!res.ok) return { ok: false, user: null, error: res.error };
  const row = res.data?.[0];
  if (!row) return { ok: true, user: null };
  return {
    ok: true,
    user: {
      uid: row.uid,
      usernameKey: row.username_key,
      displayName: row.display_name,
      salt: row.salt,
      pinHash: row.pin_hash,
      createdAt: row.created_at,
    },
  };
}

export async function dbInsertLocalUser(
  record: DbLocalUserRecord
): Promise<{ ok: boolean; conflict?: boolean; error?: string }> {
  const res = await supabaseRequest<unknown>('local_users', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: {
      uid: record.uid,
      username_key: record.usernameKey,
      display_name: record.displayName,
      salt: record.salt,
      pin_hash: record.pinHash,
      created_at: record.createdAt,
    },
  });
  if (!res.ok) {
    if (res.status === 409) return { ok: false, conflict: true, error: 'username_taken' };
    return { ok: false, error: res.error };
  }
  return { ok: true };
}

export async function dbLoadGardenSave(
  uid: string
): Promise<{ ok: boolean; save: DbGardenSaveRecord | null; error?: string }> {
  const query = `garden_saves?select=uid,save_data,owned_count,coin,updated_at&uid=eq.${encodeURIComponent(uid)}&limit=1`;
  const res = await supabaseRequest<
    Array<{
      uid: string;
      save_data: Record<string, unknown>;
      owned_count: number;
      coin: number;
      updated_at: string;
    }>
  >(query, { method: 'GET' });
  if (!res.ok) return { ok: false, save: null, error: res.error };
  const row = res.data?.[0];
  if (!row || !row.save_data || typeof row.save_data !== 'object') {
    return { ok: true, save: null };
  }
  return {
    ok: true,
    save: {
      uid: row.uid,
      saveData: row.save_data,
      ownedCount: Number(row.owned_count) || 0,
      coin: Number(row.coin) || 0,
      updatedAt: row.updated_at,
    },
  };
}

export async function dbUpsertGardenSave(input: {
  uid: string;
  saveData: Record<string, unknown>;
  ownedCount: number;
  coin: number;
}): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const updatedAt = new Date().toISOString();
  const res = await supabaseRequest<unknown>('garden_saves?on_conflict=uid', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: {
      uid: input.uid,
      save_data: input.saveData,
      owned_count: Math.max(0, Math.min(500, Math.floor(input.ownedCount))),
      coin: Math.max(0, Math.floor(input.coin)),
      updated_at: updatedAt,
    },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, updatedAt };
}

export async function dbUpsertGardenSnapshot(
  snap: DbGardenSnapshotRecord
): Promise<{ ok: boolean; error?: string }> {
  const res = await supabaseRequest<unknown>('garden_snapshots?on_conflict=uid', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: {
      uid: snap.uid,
      email: snap.email,
      display_name: snap.displayName,
      coin: Math.max(0, Math.floor(snap.coin)),
      water: Math.max(0, Math.floor(snap.water)),
      tk: Math.max(0, Math.floor(snap.tk)),
      essence: Math.max(0, Math.floor(snap.essence)),
      owned_count: Math.max(0, Math.floor(snap.ownedCount)),
      active_plots: Math.max(0, Math.floor(snap.activePlots)),
      total_plots: Math.max(0, Math.floor(snap.totalPlots)),
      afk_enabled: Boolean(snap.afkEnabled),
      day: Math.max(0, Math.floor(snap.day)),
      streak: Math.max(0, Math.floor(snap.streak)),
      ui_snapshot: snap.uiSnapshot ?? null,
      updated_at: snap.updatedAt,
    },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function dbGetGardenSnapshot(
  uid: string
): Promise<{ ok: boolean; snapshot: DbGardenSnapshotRecord | null; error?: string }> {
  const query = `garden_snapshots?select=uid,email,display_name,coin,water,tk,essence,owned_count,active_plots,total_plots,afk_enabled,day,streak,ui_snapshot,updated_at&uid=eq.${encodeURIComponent(uid)}&limit=1`;
  const res = await supabaseRequest<
    Array<{
      uid: string;
      email: string;
      display_name: string;
      coin: number;
      water: number;
      tk: number;
      essence: number;
      owned_count: number;
      active_plots: number;
      total_plots: number;
      afk_enabled: boolean;
      day: number;
      streak: number;
      ui_snapshot: Record<string, unknown> | null;
      updated_at: string;
    }>
  >(query, { method: 'GET' });
  if (!res.ok) return { ok: false, snapshot: null, error: res.error };
  const row = res.data?.[0];
  if (!row) return { ok: true, snapshot: null };
  return {
    ok: true,
    snapshot: {
      uid: row.uid,
      email: row.email,
      displayName: row.display_name,
      coin: Number(row.coin) || 0,
      water: Number(row.water) || 0,
      tk: Number(row.tk) || 0,
      essence: Number(row.essence) || 0,
      ownedCount: Number(row.owned_count) || 0,
      activePlots: Number(row.active_plots) || 0,
      totalPlots: Number(row.total_plots) || 0,
      afkEnabled: Boolean(row.afk_enabled),
      day: Number(row.day) || 0,
      streak: Number(row.streak) || 0,
      uiSnapshot:
        row.ui_snapshot && typeof row.ui_snapshot === 'object' ? row.ui_snapshot : undefined,
      updatedAt: row.updated_at,
    },
  };
}

/** Trả về null nếu chưa tạo hàm SQL hoặc không kết nối được (khi đó dùng bộ đếm trong bộ nhớ). */
export async function dbCountLoginAttempt(key: string, windowSec: number): Promise<number | null> {
  const res = await supabaseRequest<number>('rpc/count_login_attempt', {
    method: 'POST',
    body: { p_key: key, p_window_seconds: windowSec },
  });
  return res.ok && typeof res.data === 'number' ? res.data : null;
}

export async function dbClearLoginAttempts(key: string): Promise<void> {
  await supabaseRequest<unknown>(`login_attempts?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' });
}
