import React, { useState } from 'react';
import { Check, Copy, KeyRound, Link2, Lock, ShieldCheck } from 'lucide-react';
import {
  CARE_BOOKS,
  HELPERS,
  HELPER_KEYS,
  PLANTS,
  PLANT_IDS,
  THREATS,
  TIERS,
  WEATHER_INFO,
} from '../game/data';
import { getSkyMode, getWeatherAt, getPlayDay } from '../game/engine';
import type { AuthIdentity, GameState, ViewKey } from '../game/types';

interface McpConnectPanelProps {
  user?: AuthIdentity | null;
  state: GameState;
  activeView?: ViewKey;
  compact?: boolean;
}

const UI_ROUTES: Array<{ view: ViewKey; label: string; group: string; summary: string }> = [
  { view: 'home', label: 'Trang chủ', group: 'Điều hướng chính', summary: 'Tổng quan khu vườn 300 loài cây, thời tiết, lịch điểm danh 30 ngày và lối tắt chức năng.' },
  { view: 'garden', label: 'Khu vườn', group: 'Điều hướng chính', summary: 'Tối đa 12 luống đất trồng trực tiếp, tự tưới thông minh, tương thích thời tiết và sinh vật hỗ trợ.' },
  { view: 'gacha', label: 'Quay thẻ', group: 'Điều hướng chính', summary: 'Quay thẻ 300 loài cây qua 7 cấp độ hiếm (Thường → Vĩnh Hằng) và rơi mảnh ghép (4 mảnh = 1 thẻ).' },
  { view: 'book', label: 'Sổ cây', group: 'Điều hướng chính', summary: 'Bộ sưu tập 300 loài cây, nâng cấp Level 100, 8 gen (40/40), đột phá 3 bậc và tiến hoá 5 sao.' },
  { view: 'battle', label: 'Chinh chiến', group: 'Hoạt động phụ', summary: 'Đội hình 3 thẻ bài, hệ khắc chế 7 nguyên tố, nâng cấp 4 kĩ năng (Lv.1-10) bằng nguyên liệu mới và 200 ải đấu theo lượt (20 chương).' },
  { view: 'market', label: 'Chợ quê', group: 'Điều hướng chính', summary: 'Bán nông sản, giao đơn hàng thương lái và mua 3 tập sách chăm sóc cây.' },
  { view: 'shop', label: 'Cửa hàng', group: 'Điều hướng chính', summary: 'Trao đổi vé quay, nguyên liệu đột phá, phân vạn năng, thuốc tăng tốc và hộp hạt giống.' },
  { view: 'task', label: 'Nhiệm vụ & Thành tựu', group: 'Hoạt động phụ', summary: 'Lịch điểm danh 30 ngày, nhiệm vụ ngày/tuần và 66 thành tựu tự nâng độ khó.' },
  { view: 'mix', label: 'Xưởng ủ phân', group: 'Hoạt động phụ', summary: 'Ủ phân hữu cơ NPK và chế tạo phân hoá học, vi sinh, khoáng vi lượng, hữu cơ tinh chọn.' },
  { view: 'gene', label: 'Phòng lai giống', group: 'Hoạt động phụ', summary: 'Lai tạo 2 loài cây để mở khóa 30 công thức ẩn và truyền gen.' },
  { view: 'guide', label: 'Sách chăm cây', group: 'Hoạt động phụ', summary: 'Cẩm nang thời tiết 24h, lịch tưới nước, bảng NPK và di truyền học.' },
  { view: 'puzzle', label: 'Giải đố & Mẹo', group: 'Hoạt động phụ', summary: 'Lật thẻ trí nhớ, đoán bóng cây và ghép công thức NPK.' },
  { view: 'help', label: 'Hướng dẫn & MCP', group: 'Hệ thống', summary: 'Cài đặt tốc độ thử nhanh, sáng/tối, âm thanh và kết nối MCP OAuth.' },
];

export function buildFullUiSnapshot(state: GameState, activeView: ViewKey) {
  const sky = getSkyMode(state.t);
  const weather = getWeatherAt(state.t);
  const hourNow = Math.floor(((state.t % 24) + 24) % 24);
  const achTiersClaimed = Object.values(state.achClaimed).reduce((a, b) => a + b, 0);
  const invTotal = Object.values(state.inv).reduce((a, b) => a + b, 0);
  const activeOrders = state.orders.filter((o) => !o.claimed).length;

  return {
    appName: 'Vườn Mầm',
    activeView,
    theme: state.theme,
    sound: state.sound,
    fastMode: state.fast,
    navigation: UI_ROUTES,
    environment: {
      day: getPlayDay(state),
      hour: hourNow,
      sky,
      weatherKey: weather,
      weatherName: WEATHER_INFO[weather].name,
      streak: state.streak,
    },
    resources: {
      coin: state.coin,
      water: state.water,
      tickets: state.tk,
      essence: state.essence,
      universalFertilizer: state.universal,
      growthBoost: state.boost,
      materials: state.m,
    },
    afk: {
      enabled: state.afk.enabled,
      autoWater: state.afk.autoWater,
      autoHarvest: state.afk.autoHarvest,
      autoReplant: state.afk.autoReplant,
      autoWaterRule: 'Bật tưới khi độ ẩm < 30%, ngừng tưới khi độ ẩm > 90%',
    },
    soilPlots: state.plots.map((plot, idx) => {
      if (!plot) {
        return { plot: idx + 1, status: 'empty', plantingMedium: 'soil_bed' };
      }
      const def = PLANTS[plot.id];
      const status =
        plot.health <= 0
          ? 'dead'
          : plot.growth >= def.days
            ? 'ripe'
            : 'growing';
      return {
        plot: idx + 1,
        status,
        plantingMedium: 'soil_bed',
        plantId: plot.id,
        plantName: def.n,
        tier: TIERS[def.tier].name,
        growthDays: Number(plot.growth.toFixed(2)),
        targetDays: def.days,
        moisturePct: Math.round(plot.moist),
        health: Number(plot.health.toFixed(2)),
        autoWaterActive: Boolean(state.autoWaterActive?.[String(idx)]),
        threat: plot.threat
          ? {
              id: plot.threat.id,
              name: THREATS[plot.threat.id].name,
              severity: plot.threat.severity,
              cureCostCoin: THREATS[plot.threat.id].cureCostCoin,
            }
          : null,
      };
    }),
    helpers: HELPER_KEYS.map((key) => ({
      key,
      name: HELPERS[key].name,
      owned: state.helpers?.[key] || 0,
      maxCount: HELPERS[key].maxCount,
      growthBonusPct: HELPERS[key].growthBonusPct,
      moistSavePct: HELPERS[key].moistSavePct,
      counters: HELPERS[key].counters.map((t) => THREATS[t].name),
    })),
    collection: {
      ownedCount: Object.keys(state.lv).length,
      totalPlants: PLANT_IDS.length,
      discoveredRecipes: state.discoveredRecipes.length,
      totalPulls: state.totalPulls,
      pity: {
        rare: state.pityRare,
        epic: state.pityEpic,
        legendary: state.pityLeg,
      },
    },
    booksOwned: CARE_BOOKS.filter((b) => state.books[b.id]).map((b) => b.title),
    inventory: {
      totalItems: invTotal,
      uniqueCrops: Object.values(state.inv).filter((v) => v > 0).length,
      pendingMarketOrders: activeOrders,
    },
    progress: {
      achievementsTiersClaimed: achTiersClaimed,
      totalThreatsCured: state.stats.totalThreatsCured || 0,
      totalHarvest: state.stats.totalHarvest,
      totalWater: state.stats.totalWater,
      weeklyClaimed: Object.values(state.weekly.claimed || {}).filter(Boolean).length,
    },
    capturedAt: new Date().toISOString(),
  };
}

export const McpConnectPanel: React.FC<McpConnectPanelProps> = ({
  user,
  state,
  activeView = 'home',
  compact = false,
}) => {
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [linkCode, setLinkCode] = useState<string>('');
  const [linkStatus, setLinkStatus] = useState<string>('');
  const [linkOk, setLinkOk] = useState<boolean>(true);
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
      setLinkOk(false);
      setLinkStatus('Hãy đăng nhập (Tên + mã PIN hoặc Google) trước để tạo mã liên kết và đồng bộ toàn bộ giao diện.');
      return;
    }
    setBusy(true);
    setLinkStatus('');
    setLinkOk(true);
    try {
      const authToken = await user.getAuthToken();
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
      const uiSnapshot = buildFullUiSnapshot(state, activeView);
      const resp = await fetch('/api/mcp/link-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ snapshot, uiSnapshot }),
      });
      const rawText = await resp.text();
      let data: { linkCode?: string; message?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        setLinkOk(false);
        setLinkStatus(`Máy chủ /api/mcp/link-token phản hồi không hợp lệ (HTTP ${resp.status}).`);
        return;
      }
      if (!resp.ok || !data.linkCode) {
        setLinkOk(false);
        setLinkStatus(data.message || `Không tạo được mã liên kết lúc này (HTTP ${resp.status}).`);
        return;
      }
      setLinkCode(data.linkCode);
      setLinkOk(true);
      setLinkStatus('Đã tạo mã liên kết vml_... (15 phút) và đồng bộ toàn bộ giao diện web cho AI.');
    } catch {
      setLinkOk(false);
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

  // Strict gate: Do NOT display MCP Server URL or OAuth endpoints before user signs in
  if (!user) {
    return (
      <section className={compact
        ? 'rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 space-y-2'
        : 'rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3'
      }>
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h3 className={compact ? 'text-xs font-bold text-[var(--ink)]' : 'font-display font-bold text-lg text-[var(--ink)]'}>
              Kết nối MCP cho ChatGPT &amp; Claude (OAuth 2.1)
            </h3>
            <p className="text-xs sm:text-sm text-[var(--mut)] leading-relaxed">
              Vui lòng <strong>đăng nhập (Tên + mã PIN hoặc Google)</strong> ở góc trên bên phải để hiển thị URL máy chủ MCP cá nhân, cấu hình OAuth 2.1 và cho phép AI đọc toàn bộ giao diện web Vườn Mầm.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (compact) {
    return (
      <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
          <Link2 className="w-3.5 h-3.5 text-[var(--green)]" />
          Liên kết ChatGPT / Claude (MCP OAuth)
        </div>
        {renderCopyRow('mcp-compact', 'MCP Server URL', mcpUrl)}
        <button
          type="button"
          onClick={() => void handleGenerateLinkCode()}
          disabled={busy}
          className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-50 cursor-pointer"
        >
          <KeyRound className="w-3.5 h-3.5" />
          {busy ? 'Đang đồng bộ...' : 'Đồng bộ toàn bộ UI & tạo mã (15 phút)'}
        </button>
        {linkCode && (
          <div className="space-y-1 rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-1">
            {renderCopyRow('link-code', 'Mã liên kết OAuth (vml_..., dùng dán vào ChatGPT/Claude)', linkCode)}
          </div>
        )}
        {linkStatus && (
          <p
            className={`text-[11px] leading-relaxed rounded-lg px-2.5 py-2 border font-medium ${
              linkOk
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/40 text-rose-800 dark:text-rose-300'
            }`}
          >
            {linkStatus}
          </p>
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
            Đã đăng nhập <strong>{user.displayName}</strong> ({user.provider === 'local' ? 'Tài khoản nội bộ' : user.email}). Các URL MCP bên dưới đã được mở khóa và hỗ trợ AI đọc toàn bộ giao diện web qua công cụ <code>read_full_ui</code>.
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
          <strong className="text-[var(--ink)]">Đọc toàn bộ giao diện:</strong> Sau khi cấp quyền bằng mã liên kết bên dưới, AI có thể gọi công cụ <code>read_full_ui</code> để xem toàn bộ màn hình, luống đất, sâu bệnh, sinh vật hỗ trợ, trạng thái auto tưới (&lt;30% → &gt;90%) và tiến trình vườn của bạn.
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={() => void handleGenerateLinkCode()}
          disabled={busy}
          className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--green)] text-white text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          {busy ? 'Đang đồng bộ...' : 'Đồng bộ toàn bộ giao diện & tạo mã liên kết (15 phút)'}
        </button>
        {linkCode && (
          <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-1">
            {renderCopyRow('link-code-full', 'Mã liên kết cá nhân (vml_..., dán khi trang OAuth yêu cầu)', linkCode)}
          </div>
        )}
        {linkStatus && (
          <p
            className={`text-xs font-medium rounded-lg px-3 py-2 border ${
              linkOk
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/40 text-rose-800 dark:text-rose-300'
            }`}
          >
            {linkStatus}
          </p>
        )}
      </div>
    </section>
  );
};
