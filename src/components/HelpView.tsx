import React, { useState } from 'react';
import { Clock, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { GameState, ViewKey } from '../game/types';
import { McpConnectPanel } from './McpConnectPanel';

interface HelpViewProps {
  state: GameState;
  user?: FirebaseUser | null;
  activeView?: ViewKey;
  onToggleFast: () => void;
  onSkipHours: (hours: number) => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onResetGame: () => void;
}

export const HelpView: React.FC<HelpViewProps> = ({
  state,
  user,
  activeView = 'help',
  onToggleFast,
  onSkipHours,
  onToggleTheme,
  onToggleSound,
  onResetGame,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 5000);
      return;
    }
    setConfirmReset(false);
    onResetGame();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-extrabold text-[var(--ink)]">Hướng dẫn &amp; Cài đặt</h2>
        <p className="text-sm text-[var(--mut)]">
          Tiến trình được lưu tự động trên máy, và có thể đăng nhập Google để đồng bộ đám mây theo tài khoản riêng.
        </p>
      </div>

      {/* How to Play */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3 text-sm text-[var(--ink)] leading-relaxed">
        <h3 className="font-display font-bold text-lg">Cách chơi nhanh</h3>
        <ol className="list-decimal list-inside space-y-2 text-[var(--mut)]">
          <li>
            <strong className="text-[var(--ink)]">Trồng trên đất, sâu bệnh &amp; auto tưới thông minh:</strong> Gieo hạt trực tiếp xuống luống đất màu mỡ. Chế độ tự tưới tự động bật khi độ ẩm &lt;30% và ngừng tưới khi &gt;90%. Đón giun đất, chim sẻ, bọ rùa, ong mật, ếch xanh, cú mèo để tăng tốc lớn và khắc chế sâu bệnh, dịch bệnh.
          </li>
          <li>
            <strong className="text-[var(--ink)]">Sách hướng dẫn &amp; trộn phân NPK:</strong> Mua 3 tập sách chăm cây ở Chợ quê để tra cứu lịch tưới, dự báo thời tiết 24h, công thức phân NPK của đủ 150 loài cây và bí kíp lai giống.
          </li>
          <li>
            <strong className="text-[var(--ink)]">Thu hoạch &amp; bán ở Chợ quê:</strong> Cây chín thu hoạch được nông sản và tặng kèm vé quay. Chợ quê có 3 món giá cao (+35%) và 3 đơn hàng thương lái mỗi ngày.
          </li>
          <li>
            <strong className="text-[var(--ink)]">Quay thẻ &amp; 8 đặc tính gen:</strong> Quay thẻ qua 6 cấp độ (Thường → Thần thoại). Thẻ trùng dùng nâng 4 gen trội và 4 gen lặn trong Sổ cây, giúp tăng tốc lớn, kháng bệnh, quang hợp mạnh và thu hoạch vàng.
          </li>
          <li>
            <strong className="text-[var(--ink)]">Lai giống &amp; 30 công thức ẩn:</strong> Ghép 2 loài cây trong Phòng di truyền để mở khóa giống hiếm và thừa hưởng gen từ bố mẹ (gen h tăng tỉ lệ di truyền và đột biến).
          </li>
          <li>
            <strong className="text-[var(--ink)]">Nhiệm vụ ngày, tuần &amp; 50 thành tựu:</strong> Hoàn thành nhiệm vụ và nhận thưởng 50 thành tựu tự động nâng độ khó mỗi khi vượt mốc.
          </li>
        </ol>
      </section>

      {/* Time & Simulation Controls */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[var(--green)]" />
          <h3 className="font-display font-bold text-lg text-[var(--ink)]">Thời gian &amp; Thử nhanh</h3>
        </div>
        <p className="text-sm text-[var(--mut)]">
          Chế độ hiện tại:{' '}
          <strong className="text-[var(--ink)]">
            {state.fast ? 'Thử nhanh (1 phút thật = 1 ngày game)' : 'Thời gian thật (cây vẫn lớn khi đóng trang)'}
          </strong>
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={onToggleFast}
            className="btn-tactile px-4 py-2 rounded-xl bg-[var(--green)] text-white text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] cursor-pointer"
          >
            {state.fast ? 'Về thời gian thật' : 'Bật thử nhanh'}
          </button>
          <button
            onClick={() => onSkipHours(6)}
            className="btn-tactile px-4 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_var(--line)] cursor-pointer"
          >
            Tua nhanh +6 giờ
          </button>
          <button
            onClick={() => onSkipHours(24)}
            className="btn-tactile px-4 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_var(--line)] cursor-pointer"
          >
            Sang ngày mới (+24 giờ)
          </button>
        </div>
      </section>

      {/* Preferences & Data Reset */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
        <h3 className="font-display font-bold text-lg text-[var(--ink)]">Giao diện &amp; Dữ liệu</h3>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={onToggleTheme}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] cursor-pointer"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {state.theme === 'dark' ? 'Chuyển nền sáng' : 'Chuyển nền tối'}
          </button>

          <button
            onClick={onToggleSound}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] cursor-pointer"
          >
            {state.sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {state.sound ? 'Đang bật âm thanh' : 'Đang tắt âm thanh'}
          </button>

          <button
            onClick={handleResetClick}
            className={`btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              confirmReset
                ? 'bg-rose-600 text-white shadow-[0_3px_0_#9f1239]'
                : 'bg-[var(--paper-alt)] border border-[var(--line)] text-rose-700 dark:text-rose-400'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            {confirmReset ? 'Bấm lần nữa để xóa dữ liệu' : 'Chơi lại từ đầu'}
          </button>
        </div>
      </section>

      {/* MCP & OAuth 2.1 Setup for ChatGPT and Claude */}
      <McpConnectPanel user={user} state={state} activeView={activeView} />
    </div>
  );
};
