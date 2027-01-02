import type { GameState } from '../game/types';

interface Props {
  local: GameState;
  cloud: GameState;
  cloudUpdatedAt: string;
  onKeepLocal: () => void;
  onUseCloud: () => void;
}

const summary = (s: GameState) =>
  `${Object.keys(s.lv).length} loài cây · ${Math.round(s.coin)} xu · ${s.stats?.totalHarvest || 0} lần thu hoạch`;

export function SyncConflictModal({ local, cloud, cloudUpdatedAt, onKeepLocal, onUseCloud }: Props) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label="Chọn bản lưu" className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[var(--paper)] text-[var(--ink)] p-5 space-y-3">
        <h2 className="text-xl font-bold">Hai bản lưu khác nhau</h2>
        <p className="text-sm">Chọn bản bạn muốn giữ. Bản còn lại được sao lưu tạm trên máy này.</p>
        <button onClick={onKeepLocal} className="w-full text-left rounded-xl border border-[var(--line)] p-3 cursor-pointer">
          <strong>Giữ bản trên máy này</strong>
          <span className="block text-sm">{summary(local)}</span>
        </button>
        <button onClick={onUseCloud} className="w-full text-left rounded-xl border border-[var(--line)] p-3 cursor-pointer">
          <strong>Dùng bản trên đám mây</strong>
          <span className="block text-sm">{summary(cloud)}</span>
          <span className="block text-xs opacity-70">Lưu lúc {new Date(cloudUpdatedAt).toLocaleString('vi-VN')}</span>
        </button>
      </div>
    </div>
  );
}
