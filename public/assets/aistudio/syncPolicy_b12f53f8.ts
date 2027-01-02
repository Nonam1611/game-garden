import type { GameState } from './types';

/** Thông tin đồng bộ, lưu riêng với bản lưu game. */
export interface SyncMeta {
  owner: string | null; // uid của tài khoản đang sở hữu vườn trên máy (null = khách)
  dirty: boolean; // có thao tác chưa đẩy lên cloud
  rev: number; // tăng sau mỗi thao tác, để biết có thao tác mới trong lúc đang đồng bộ
  base: string | null; // updatedAt của bản cloud mà máy đã đồng bộ lần cuối
}
export type SyncAction = 'upload' | 'download' | 'conflict' | 'noop';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

const META_KEY = 'vuonmam4-sync';
const stashKey = (uid: string) => `vuonmam4-acc:${uid}`;
const emptyMeta = (owner: string | null = null): SyncMeta => ({ owner, dirty: false, rev: 0, base: null });

export function readMeta(store: Store): SyncMeta {
  try {
    return { ...emptyMeta(), ...JSON.parse(store.getItem(META_KEY) || '{}') };
  } catch {
    return emptyMeta();
  }
}

export function writeMeta(store: Store, patch: Partial<SyncMeta>): void {
  try {
    store.setItem(META_KEY, JSON.stringify({ ...readMeta(store), ...patch }));
  } catch {
    // Hết dung lượng lưu trữ: bỏ qua
  }
}

export function markLocalChange(store: Store): void {
  writeMeta(store, { dirty: true, rev: readMeta(store).rev + 1 });
}

export function isPristine(state: GameState, meta: SyncMeta): boolean {
  return !meta.dirty && !meta.base && !state.totalPulls && !state.stats?.totalHarvest && state.coin === 80;
}

export function decideSync(input: {
  meta: SyncMeta;
  cloudUpdatedAt: string | null;
  pristine: boolean;
}): SyncAction {
  const { meta, cloudUpdatedAt, pristine } = input;
  if (!cloudUpdatedAt) return 'upload';
  if (!meta.base) return pristine ? 'download' : 'conflict';
  if (Date.parse(meta.base) === Date.parse(cloudUpdatedAt)) return meta.dirty ? 'upload' : 'noop';
  return meta.dirty ? 'conflict' : 'download';
}

/**
 * Khi đăng nhập tài khoản khác chủ vườn hiện tại: cất vườn cũ riêng,
 * lấy lại vườn đã cất của tài khoản mới (hoặc tạo vườn mới).
 */
export function switchOwner(
  store: Store,
  uid: string,
  current: GameState,
  fresh: () => GameState
): { state: GameState; switched: boolean } {
  const meta = readMeta(store);
  if (!meta.owner || meta.owner === uid) {
    writeMeta(store, { owner: uid });
    return { state: current, switched: false };
  }
  // Nếu không cất được vườn cũ (hết dung lượng) thì lỗi ném ra, không ghi đè gì
  store.setItem(stashKey(meta.owner), JSON.stringify({ state: current, meta }));
  let saved: { state: GameState; meta: SyncMeta } | null = null;
  try {
    saved = JSON.parse(store.getItem(stashKey(uid)) || 'null');
  } catch {
    saved = null;
  }
  writeMeta(store, saved ? saved.meta : emptyMeta(uid));
  return { state: saved ? saved.state : fresh(), switched: true };
}
