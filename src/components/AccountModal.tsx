import { getPlayDay } from '../game/engine';
import React, { useRef, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  KeyRound,
  LogIn,
  LogOut,
  Upload,
  User,
  X,
} from 'lucide-react';
import { exportBackupCode, exportBackupJson, parseBackupInput } from '../game/backup';
import { PLANT_IDS } from '../game/data';
import type { AuthIdentity, GameState, ViewKey } from '../game/types';
import { McpConnectPanel } from './McpConnectPanel';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthIdentity | null;
  authBusy: boolean;
  authError?: string;
  syncStatus: string;
  cloudSyncAvailable?: boolean;
  cloudIssue?: 'ok' | 'missing_url' | 'missing_key' | 'invalid_url' | '';
  state: GameState;
  activeView?: ViewKey;
  onLocalAuth: (mode: 'register' | 'login', username: string, pin: string) => Promise<void>;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onUploadCloud: () => void;
  onDownloadCloud: () => void;
  onImportState: (nextState: GameState) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  user,
  authBusy,
  authError,
  syncStatus,
  cloudSyncAvailable = false,
  cloudIssue = '',
  state,
  activeView = 'home',
  onLocalAuth,
  onSignInGoogle,
  onSignOut,
  onUploadCloud,
  onDownloadCloud,
  onImportState,
}) => {
  const [authTab, setAuthTab] = useState<'local' | 'google'>('local');
  const [localMode, setLocalMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showBackup, setShowBackup] = useState(false);
  const [backupInput, setBackupInput] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const ownedCount = Object.keys(state.lv).length;

  const handleSubmitLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLocalAuth(localMode, username, pin);
  };

  const handleCopyBackup = async () => {
    try {
      const code = exportBackupCode(state);
      await navigator.clipboard.writeText(code);
      setCopiedBackup(true);
      setBackupMsg({ ok: true, text: 'Đã sao chép mã sao lưu (VM1:...). Hãy cất ở nơi an toàn để mang sang máy khác.' });
      window.setTimeout(() => setCopiedBackup(false), 2000);
    } catch {
      const code = exportBackupCode(state);
      setBackupInput(code);
      setBackupMsg({ ok: true, text: 'Mã sao lưu đã hiện trong ô bên dưới — bạn hãy bôi đen và copy thủ công.' });
    }
  };

  const handleDownloadJson = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vuon-mam-backup-ngay-${getPlayDay(state)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg({ ok: true, text: 'Đã tải file sao lưu .json về máy.' });
  };

  const handleRestoreFromText = () => {
    const res = parseBackupInput(backupInput);
    if (!res.ok) {
      setBackupMsg({ ok: false, text: res.error });
      return;
    }
    onImportState(res.state);
    setBackupInput('');
    setBackupMsg({ ok: true, text: 'Khôi phục khu vườn thành công!' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 256 * 1024) {
      setBackupMsg({ ok: false, text: 'File vượt quá giới hạn 256 KB.' });
      return;
    }
    try {
      const text = await file.text();
      const res = parseBackupInput(text);
      if (!res.ok) {
        setBackupMsg({ ok: false, text: res.error });
        return;
      }
      onImportState(res.state);
      setBackupMsg({ ok: true, text: `Đã khôi phục khu vườn từ "${file.name}".` });
    } catch {
      setBackupMsg({ ok: false, text: 'Không đọc được nội dung file đã chọn.' });
    }
  };

  const renderBackupSection = () => (
    <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 space-y-2.5">
      <button
        type="button"
        onClick={() => setShowBackup((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-xs font-bold text-[var(--ink)] cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5 text-[var(--green)]" />
          Sao lưu &amp; Khôi phục khu vườn (Mã / File JSON)
        </span>
        <span className="text-[var(--mut)]">{showBackup ? 'Thu gọn' : 'Mở'}</span>
      </button>

      {showBackup && (
        <div className="space-y-2.5 pt-1 border-t border-[var(--line)]">
          <p className="text-[11px] text-[var(--mut)] leading-relaxed">
            Dùng để chuyển khu vườn sang điện thoại/máy tính khác hoặc sao lưu an toàn mà không cần tài khoản Google.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopyBackup()}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
            >
              {copiedBackup ? <Check className="w-3.5 h-3.5 text-[var(--green)]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedBackup ? 'Đã sao chép' : 'Copy mã sao lưu'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Tải file .json
            </button>
          </div>

          <textarea
            value={backupInput}
            onChange={(e) => setBackupInput(e.target.value)}
            rows={2}
            placeholder="Dán mã sao lưu VM1:... hoặc nội dung JSON tại đây"
            className="w-full rounded-lg bg-[var(--paper)] border border-[var(--line)] px-2.5 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--mut)] resize-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRestoreFromText}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[var(--green)] text-white text-xs font-bold shadow-[0_2px_0_var(--green-dark)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Khôi phục từ mã
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Chọn file .json
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              className="hidden"
              onChange={(e) => void handleRestoreFile(e)}
            />
          </div>

          {backupMsg && (
            <p
              className={`text-[11px] font-medium leading-relaxed ${
                backupMsg.ok
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {backupMsg.text}
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-bounce w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display font-extrabold text-2xl text-[var(--ink)]">
              Tài khoản cá nhân
            </h3>
            <p className="text-xs text-[var(--mut)]">
              Hỗ trợ Tên + Mã PIN (không cần cấu hình Firebase OAuth), Google Cloud và sao lưu mã vườn.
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
          <div className="space-y-3.5">
            {/* Auth Method Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)]">
              <button
                type="button"
                onClick={() => setAuthTab('local')}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  authTab === 'local'
                    ? 'bg-[var(--green)] text-white'
                    : 'text-[var(--mut)] hover:text-[var(--ink)]'
                }`}
              >
                Tên + Mã PIN (Nhanh)
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('google')}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  authTab === 'google'
                    ? 'bg-[var(--wood)] text-white'
                    : 'text-[var(--mut)] hover:text-[var(--ink)]'
                }`}
              >
                Google (Cloud)
              </button>
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 p-3 text-xs font-medium text-rose-800 dark:text-rose-300 leading-relaxed">
                {authError}
              </div>
            )}

            {authTab === 'local' ? (
              <form onSubmit={(e) => void handleSubmitLocal(e)} className="space-y-3">
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 text-xs text-[var(--mut)] leading-relaxed">
                  {cloudSyncAvailable ? (
                    <>
                      Đã bật đồng bộ đám mây! Tạo hoặc đăng nhập bằng <strong className="text-[var(--ink)]">Tên + Mã PIN</strong> để tự động lưu và chơi tiếp trên mọi trình duyệt &amp; thiết bị.
                    </>
                  ) : (
                    <>
                      Không cần email hay OAuth Firebase. Tài khoản được <strong className="text-[var(--ink)]">giữ đăng nhập 30 ngày &amp; lưu bền trên trình duyệt này</strong> (không mất khi reload hay máy chủ khởi động lại). Muốn sang thiết bị khác, dùng mã <strong>VM1/JSON</strong> hoặc tab <strong>Google (Cloud)</strong>.
                      {cloudIssue && cloudIssue !== 'ok' && (
                        <span className="block mt-1.5 font-semibold text-amber-800 dark:text-amber-300">
                          {cloudIssue === 'invalid_url'
                            ? 'Lưu ý: Biến SUPABASE_URL trên máy chủ chưa đúng định dạng https://<id>.supabase.co.'
                            : 'Lưu ý: Máy chủ hiện chưa nhận đủ biến SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY nên tài khoản chưa lưu lên Supabase.'}
                        </span>
                      )}
                    </>
                  )}
                </div>

                <div className="flex gap-2 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setLocalMode('register')}
                    className={`flex-1 py-1.5 rounded-lg border cursor-pointer ${
                      localMode === 'register'
                        ? 'border-[var(--green)] bg-emerald-500/10 text-[var(--ink)]'
                        : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    Tạo mới
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocalMode('login')}
                    className={`flex-1 py-1.5 rounded-lg border cursor-pointer ${
                      localMode === 'login'
                        ? 'border-[var(--green)] bg-emerald-500/10 text-[var(--ink)]'
                        : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    Đăng nhập
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--ink)]">Tên người chơi</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="VD: Minh Vườn Xanh"
                      minLength={2}
                      maxLength={32}
                      required
                      autoComplete="username"
                      className="mt-1 w-full rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] px-3 py-2.5 text-sm text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--ink)]">Mã PIN / Mật khẩu (4–24 ký tự, tạo mới từ 6)</span>
                    <input
                      type="password"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Nhập mã PIN..."
                      minLength={4}
                      maxLength={24}
                      required
                      autoComplete={localMode === 'register' ? 'new-password' : 'current-password'}
                      className="mt-1 w-full rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] px-3 py-2.5 text-sm text-[var(--ink)]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--green)] text-white font-bold text-sm shadow-[0_4px_0_var(--green-dark)] disabled:opacity-50 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {authBusy
                    ? 'Đang xử lý...'
                    : localMode === 'register'
                      ? 'Tạo tài khoản & Mở khóa MCP'
                      : 'Đăng nhập & Mở khóa MCP'}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 text-xs text-[var(--mut)] leading-relaxed">
                  Đăng nhập Google để đồng bộ trực tiếp lên đám mây Firestore. Cần thêm tên miền hiện tại vào <strong>Firebase Auth → Authorized domains</strong> nếu chạy trên tên miền riêng.
                </div>
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={authBusy}
                  className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--green)] text-white font-bold text-sm shadow-[0_4px_0_var(--green-dark)] disabled:opacity-50 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  {authBusy ? 'Đang đăng nhập...' : 'Đăng nhập bằng Google'}
                </button>
              </div>
            )}

            {renderBackupSection()}
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[var(--green)] text-white flex items-center justify-center font-display font-extrabold text-lg shrink-0">
                {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-[var(--ink)] truncate">
                  {user.displayName || 'Người làm vườn'}
                </div>
                <div className="text-xs text-[var(--mut)] truncate">
                  {user.provider === 'local'
                    ? cloudSyncAvailable
                      ? 'Đồng bộ Supabase · Đã mở khóa MCP'
                      : 'Lưu cục bộ · Đã mở khóa MCP'
                    : user.email}
                </div>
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

            {(user.provider === 'google' || cloudSyncAvailable) && (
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
            )}

            <McpConnectPanel compact user={user} state={state} activeView={activeView} />

            {renderBackupSection()}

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
