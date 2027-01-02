import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompactSave } from '../src/game/compactSave';
import { createInitialState, getPlayDay, hydrateState } from '../src/game/engine';
import { decideSync, isPristine, markLocalChange, readMeta, switchOwner, writeMeta } from '../src/game/syncPolicy';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const T1 = '2027-01-01T00:00:00.000Z';
const T2 = '2027-01-02T00:00:00.000Z';
const meta = (dirty: boolean, base: string | null) => ({ owner: 'a', dirty, rev: 0, base });

test('thao tác chưa đẩy lên không bị bản cloud cũ ghi đè', () => {
  assert.equal(decideSync({ meta: meta(true, T1), cloudUpdatedAt: T1, pristine: false }), 'upload');
});
test('hai máy cùng thay đổi thì hỏi người chơi', () => {
  assert.equal(decideSync({ meta: meta(true, T1), cloudUpdatedAt: T2, pristine: false }), 'conflict');
});
test('máy không đổi thì nhận bản cloud mới, cùng bản thì không làm gì', () => {
  assert.equal(decideSync({ meta: meta(false, T1), cloudUpdatedAt: T2, pristine: false }), 'download');
  assert.equal(decideSync({ meta: meta(false, T1), cloudUpdatedAt: '2027-01-01T00:00:00+00:00', pristine: false }), 'noop');
});
test('máy chưa từng đồng bộ: vườn mới thì tải, có tiến trình thì hỏi', () => {
  const s = createInitialState();
  assert.equal(isPristine(s, meta(false, null)), true);
  assert.equal(isPristine({ ...s, coin: 500 }, meta(false, null)), false);
  assert.equal(decideSync({ meta: meta(false, null), cloudUpdatedAt: T1, pristine: false }), 'conflict');
});
test('đổi tài khoản không mang vườn người trước sang, và lấy lại được', () => {
  const store = memory();
  writeMeta(store, { owner: 'a', base: T1 });
  markLocalChange(store);
  const rich = { ...createInitialState(), coin: 999 };
  const b = switchOwner(store, 'b', rich, createInitialState);
  assert.equal(b.state.coin, 80);
  const a = switchOwner(store, 'a', b.state, createInitialState);
  assert.equal(a.state.coin, 999);
  assert.equal(readMeta(store).dirty, true);
});
test('bản lưu Google: không có undefined, không quá 100 khóa, đủ chợ hạt giống và eco', () => {
  const s = createInitialState();
  s.exhibition.lastRank = undefined;
  const save = buildCompactSave(s);
  assert.ok(Object.keys(save).length <= 100);
  assert.ok('npcSeedOffers' in save && 'seedShopDay' in save && 'eco' in save);
  assert.ok(!('lastRank' in (save.exhibition as object)));
});
test('ngày chơi bắt đầu từ 1', () => {
  assert.equal(getPlayDay(createInitialState()), 1);
  assert.equal(getPlayDay(hydrateState({ plots: [], day: 20821 })), 1);
});
