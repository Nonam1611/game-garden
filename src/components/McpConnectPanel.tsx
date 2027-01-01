import React, { useState } from 'react';
import { Check, Copy, KeyRound, Link2, ShieldCheck } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { GameState } from '../game/types';

interface McpConnectPanelProps {
  user?: FirebaseUser | null;
  state: GameState;
  compact?: boolean;
}

export const McpConnectPanel: React.FC<McpConnectPanelProps> = ({
  user,
  state,
  compact = false,
}) => {
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [linkCode, setLinkCode] = useState<string>('');
  const [linkStatus, setLinkStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const mcpUrl = `${origin}/mcp`;
  const authServerMeta = `${origin}/.well-known/oauth-authorization-server`;
  const resourceMeta = `${origin}/.well-known/oauth-protected-resource`;
  const authorizeUrl = `${origin}/oauth/authorize`;
  const tokenUrl = `${origin}/oauth/token`;
  const registerUrl = `${origin}/oauth/register`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setLinkStatus('Không thể sao chép tự động, hãy bôi đen và copy thủ công.');
    }
  };

  const handleGenerateLinkCode = async () => {
    if (!user) {
      setLinkStatus('Hãy đăng nhập Google trước để tạo mã liên kết vườn cá nhân.');
      return;
    }
    setBusy(true);
    setLinkStatus('');
    try {
      const idToken = await user.getIdToken();
      const snapshot = {
        coin: state.coin,
        water: state.water,
        tk: state.tk,
        essence: state.essence,
        ownedCount: Object.keys(state.lv).length,
        activePlots: state.plots.filter(Boolean).length,
        totalPlots: state.plots.length,
        afkEnabled: state.afk.enabled,
        day: state.day,
        streak: state.streak,
      };
      const resp = await fetch('/api/mcp/link-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ snapshot }),
      });
      const data = (await resp.json()) as { linkCode?: string; message?: string };
      if (!resp.ok || !data.linkCode) {
        setLinkStatus(data.message || 'Không tạo được mã liên kết lúc này.');
        return;
      }
      setLinkCode(data.linkCode);
      setLinkStatus('Đã tạo mã liên kết (hiệu lực 15 phút) và đồng bộ tóm tắt khu vườn.');
    } catch {
      setLinkStatus('Lỗi kết nối máy chủ MCP.');
    } finally {
      setBusy(false);
    }
  };

  const renderCopyRow = (key: string, label: string, value: string) => (
    <div key={key} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] px-3 py-2">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-[var(--mut)]">{label}</div>
        <code className="block text-xs text-[var(--ink)] truncate">{value}</code>
      </div>
      <button
        type="button"
        onClick={() => void copyText(key, value)}
        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer hover:border-[var(--green)]"
      >
        {copiedKey === key ? <Check className="w-3.5 h-3.5 text-[var(--green)]" /> : <Copy className="w-3.5 h-3.5" />}
        {copiedKey === key ? 'Đã copy' : 'Copy'}
      </button>
    </div>
  );

  if (compact) {
    return (
      <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
          <Link2 className="w-3.5 h-3.5 text-[var(--green)]" />
          Liên kết ChatGPT / Claude (MCP OAuth)
        </div>
        {renderCopyRow('mcp-compact', 'MCP Server URL', mcpUrl)}
        {user && (
          <button
            type="button"
            onClick={() => void handleGenerateLinkCode()}
            disabled={busy}
            className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-50 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {busy ? 'Đang tạo mã...' : 'Tạo mã liên kết vườn (15 phút)'}
          </button>
        )}
        {linkCode && (
          <div className="space-y-1">
            {renderCopyRow('link-code', 'Mã dán vào trang cấp quyền OAuth', linkCode)}
          </div>
        )}
        {linkStatus && (
          <p className="text-[11px] text-[var(--mut)] leading-relaxed">{linkStatus}</p>
        )}
      </div>
    );
  }

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--green)]" />
            Kết nối MCP cho ChatGPT &amp; Claude (OAuth 2.1)
          </h3>
          <p className="text-xs sm:text-sm text-[var(--mut)] mt-0.5">
            Hỗ trợ tự động khám phá OAuth 2.1 (PKCE S256) và Dynamic Client Registration (RFC 7591).
          </p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {renderCopyRow('mcp', 'MCP Server URL (Streamable HTTP)', mcpUrl)}
        {renderCopyRow('meta-as', 'OAuth Authorization Server Metadata', authServerMeta)}
        {renderCopyRow('meta-rs', 'OAuth Protected Resource Metadata', resourceMeta)}
        {renderCopyRow('authorize', 'Authorization Endpoint', authorizeUrl)}
        {renderCopyRow('token', 'Token Endpoint', tokenUrl)}
        {renderCopyRow('register', 'Dynamic Registration Endpoint', registerUrl)}
      </div>

      <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 space-y-2.5 text-xs sm:text-sm text-[var(--mut)] leading-relaxed">
        <div>
          <strong className="text-[var(--ink)]">Trên ChatGPT:</strong> Settings → Connectors → Create / Add custom MCP Server → dán <code>{mcpUrl}</code> → chọn xác thực <strong>OAuth</strong>.
        </div>
        <div>
          <strong className="text-[var(--ink)]">Trên Claude:</strong> Settings → Connectors → Add custom connector → dán <code>{mcpUrl}</code> → Claude tự đọc metadata và mở trang cấp quyền OAuth 2.1.
        </div>
        <div>
          <strong className="text-[var(--ink)]">Lưu ý Vercel:</strong> Hãy đặt biến môi trường <code>MCP_OAUTH_SECRET</code> (chuỗi ngẫu nhiên ≥ 32 ký tự) trong Vercel Project Settings để token OAuth không bị hết hiệu lực giữa các lần khởi động lại serverless.
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={() => void handleGenerateLinkCode()}
          disabled={busy || !user}
          className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--green)] text-white text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          {busy ? 'Đang tạo mã...' : 'Tạo mã liên kết vườn cá nhân (15 phút)'}
        </button>
        {!user && (
          <p className="text-xs text-[var(--mut)]">
            Đăng nhập Google ở góc trên bên phải nếu bạn muốn AI đọc thêm tóm tắt khu vườn cá nhân (quyền <code>garden:read</code>).
          </p>
        )}
        {linkCode && renderCopyRow('link-code-full', 'Mã liên kết cá nhân (dán khi trang OAuth yêu cầu)', linkCode)}
        {linkStatus && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{linkStatus}</p>}
      </div>
    </section>
  );
};
