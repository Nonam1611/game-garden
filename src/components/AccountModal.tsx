import React from 'react';
import { CloudDownload, CloudUpload, LogIn, LogOut, User, X } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { PLANT_IDS } from '../game/data';
import type { GameState, ViewKey } from '../game/types';
import { McpConnectPanel } from './McpConnectPanel';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  user: FirebaseUser | null;
  authBusy: boolean;
  authError?: string;
  syncStatus: string;
  state: GameState;
  activeView?: ViewKey;
  onSignIn: () => void;
  onSignOut: () => void;
  onUploadCloud: () => void;
  onDownloadCloud: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  user,
  authBusy,
  authError,
  syncStatus,
  state,
  activeView = 'home',
  onSignIn,
  onSignOut,
  onUploadCloud,
  onDownloadCloud,
}) => {
  if (!open) return null;

  const ownedCount = Object.keys(state.lv).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-bounce w-full max-w-md rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display font-extrabold text-2xl text-[var(--ink)]">
              Tài khoản cá nhân
            </h3>
            <p className="text-xs text-[var(--mut)]">
              Đồng bộ khu vườn, 150 loài cây và thành tựu riêng theo từng người chơi.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="space-y-4 pt-1">
            <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 text-sm text-[var(--mut)] leading-relaxed">
              Hiện bạn đang chơi ở chế độ <strong className="text-[var(--ink)]">Khách (lưu trên máy này)</strong>. Đăng nhập Google để tạo hồ sơ riêng và lưu đồng bộ lên đám mây an toàn.
            </div>
            {authError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 p-3 text-xs font-medium text-rose-800 dark:text-rose-300 leading-relaxed">
                {authError}
              </div>
            )}
            <button
              onClick={onSignIn}
              disabled={authBusy}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--green)] text-white font-bold text-sm shadow-[0_4px_0_var(--green-dark)] disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {authBusy ? 'Đang đăng nhập...' : 'Đăng nhập bằng Google'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[var(--green)] text-white flex items-center justify-center font-display font-extrabold text-lg shrink-0">
                {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-[var(--ink)] truncate">
                  {user.displayName || 'Người làm vườn'}
                </div>
                <div className="text-xs text-[var(--mut)] truncate">{user.email}</div>
              </div>
              <User className="w-4 h-4 text-[var(--mut)] shrink-0" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center rounded-xl border border-[var(--line)] p-3 tabular-nums">
              <div>
                <div className="font-display font-bold text-base text-[var(--ink)]">
                  {ownedCount}/{PLANT_IDS.length}
                </div>
                <div className="text-[11px] text-[var(--mut)]">Bộ sưu tập</div>
              </div>
              <div>
                <div className="font-display font-bold text-base text-[var(--ink)]">
                  {state.coin}
                </div>
                <div className="text-[11px] text-[var(--mut)]">Xu</div>
              </div>
              <div>
                <div className="font-display font-bold text-base text-[var(--ink)]">
                  {state.totalPulls}
                </div>
                <div className="text-[11px] text-[var(--mut)]">Lượt quay</div>
              </div>
            </div>

            {syncStatus && (
              <p className="text-xs text-center font-medium text-emerald-700 dark:text-emerald-400">
                {syncStatus}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onUploadCloud}
                disabled={authBusy}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-50 cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                Lưu đám mây
              </button>
              <button
                onClick={onDownloadCloud}
                disabled={authBusy}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-[var(--ink)] text-xs font-bold shadow-[0_3px_0_var(--line)] disabled:opacity-50 cursor-pointer"
              >
                <CloudDownload className="w-4 h-4" />
                Tải đám mây
              </button>
            </div>

            <McpConnectPanel compact user={user} state={state} activeView={activeView} />

            <button
              onClick={onSignOut}
              disabled={authBusy}
              className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-rose-700 dark:text-rose-400 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
