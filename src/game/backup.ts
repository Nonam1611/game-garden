import { hydrateState } from './engine';
import type { GameState } from './types';

const BACKUP_PREFIX = 'VM1:';
const MAX_BACKUP_BYTES = 256 * 1024;

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/** Exports the current garden state as a portable versioned backup code (VM1:...). */
export function exportBackupCode(state: GameState): string {
  const payload = {
    v: 1,
    exportedAt: new Date().toISOString(),
    state,
  };
  return `${BACKUP_PREFIX}${utf8ToBase64(JSON.stringify(payload))}`;
}

/** Exports the current garden state as a human-readable JSON file string. */
export function exportBackupJson(state: GameState): string {
  return JSON.stringify(
    {
      v: 1,
      app: 'Vườn Mầm',
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

/** Validates and parses either a VM1:... backup code or raw JSON export into a safe GameState. */
export function parseBackupInput(rawInput: string): { ok: true; state: GameState } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Hãy dán mã sao lưu hoặc chọn file .json trước.' };
  }
  if (trimmed.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Dữ liệu sao lưu vượt quá giới hạn cho phép (256 KB).' };
  }

  let jsonText = trimmed;
  if (trimmed.startsWith(BACKUP_PREFIX)) {
    try {
      jsonText = base64ToUtf8(trimmed.slice(BACKUP_PREFIX.length).replace(/\s+/g, ''));
    } catch {
      return { ok: false, error: 'Mã sao lưu VM1 bị lỗi hoặc không đúng định dạng.' };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Không đọc được định dạng mã sao lưu / JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Cấu trúc dữ liệu sao lưu không hợp lệ.' };
  }

  const record = parsed as Record<string, unknown>;
  const candidate =
    record['state'] && typeof record['state'] === 'object' && !Array.isArray(record['state'])
      ? (record['state'] as Partial<GameState>)
      : (record as Partial<GameState>);

  if (!Array.isArray(candidate.plots) && typeof candidate.coin !== 'number') {
    return { ok: false, error: 'File hoặc mã này không chứa dữ liệu khu vườn Vườn Mầm hợp lệ.' };
  }

  return { ok: true, state: hydrateState(candidate) };
}
