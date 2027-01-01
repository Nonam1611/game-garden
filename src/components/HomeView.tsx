import React from 'react';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Dna,
  FlaskConical,
  HelpCircle,
  Puzzle,
  Sparkles,
  Sprout,
  Store,
  ShoppingBasket,
} from 'lucide-react';
import { ACHIEVEMENTS, getAchievementTarget } from '../game/achievements';
import { PLANT_IDS, PLANTS, WEATHER_INFO } from '../game/data';
import { getFeaturedPlantId, getSkyMode, getWeatherAt } from '../game/engine';
import type { GameState, ViewKey } from '../game/types';
import { PlantArt, SceneFrame } from './SceneFrame';

interface HomeViewProps {
  state: GameState;
  onNavigate: (view: ViewKey) => void;
  onClaimCheckin: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onNavigate,
  onClaimCheckin,
}) => {
  const sky = getSkyMode(state.t);
  const weather = getWeatherAt(state.t);
  const wInfo = WEATHER_INFO[weather];
  const featuredId = getFeaturedPlantId(state.day);
  const ownedCount = Object.keys(state.lv).length;
  const activePlots = state.plots.filter(Boolean);
  const ripeCount = activePlots.filter((p) => p && p.growth >= PLANTS[p.id].days && p.health > 0).length;
  const thirstyCount = activePlots.filter((p) => p && p.moist < 30 && p.health > 0).length;
  const invCount = Object.values(state.inv).reduce((a, b) => a + b, 0);
  const readyBags = state.bags.filter((b) => b.ready <= state.t).length;
  const spareCards = Object.values(state.dup).reduce((a, b) => a + b, 0);
  const booksOwned = Object.values(state.books).filter(Boolean).length;
  const readyAch = ACHIEVEMENTS.filter(
    (a) => a.metric(state) >= getAchievementTarget(a, state.achClaimed[a.id] || 0)
  ).length;

  const canCheckin = state.lastCheckinDay !== state.day;

  const menuCards: Array<{
    view: ViewKey;
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
    hint?: string;
  }> = [
    {
      view: 'garden',
      title: 'Khu vườn',
      desc: 'Gieo hạt, tưới nước, treo máy AFK và thu hoạch.',
      icon: <Sprout className="w-5 h-5" />,
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12',
      hint: state.afk.enabled ? 'Đang AFK' : ripeCount > 0 ? `${ripeCount} chín` : thirstyCount > 0 ? `${thirstyCount} khát` : `${activePlots.length}/${state.plots.length} luống`,
    },
    {
      view: 'gacha',
      title: 'Quay thẻ',
      desc: 'Sưu tầm 150 loài cây qua 6 cấp độ hiếm.',
      icon: <Sparkles className="w-5 h-5" />,
      accent: 'text-amber-700 dark:text-amber-400 bg-amber-500/12',
      hint: `${state.tk} vé`,
    },
    {
      view: 'book',
      title: 'Sổ cây & 8 Gen',
      desc: 'Dùng thẻ trùng nâng 4 gen trội và 4 gen lặn.',
      icon: <BookOpen className="w-5 h-5" />,
      accent: 'text-sky-700 dark:text-sky-400 bg-sky-500/12',
      hint: spareCards > 0 ? `${spareCards} thẻ dư` : `${ownedCount}/${PLANT_IDS.length}`,
    },
    {
      view: 'gene',
      title: 'Phòng lai giống',
      desc: 'Kết hợp hai loài mở khóa 30 công thức ẩn.',
      icon: <Dna className="w-5 h-5" />,
      accent: 'text-purple-700 dark:text-purple-400 bg-purple-500/12',
      hint: `${state.discoveredRecipes.length}/30 ct`,
    },
    {
      view: 'market',
      title: 'Chợ quê',
      desc: 'Bán nông sản, giao đơn làng và mua sách chăm cây.',
      icon: <ShoppingBasket className="w-5 h-5" />,
      accent: 'text-orange-700 dark:text-orange-400 bg-orange-500/12',
      hint: invCount > 0 ? `${invCount} món` : 'Đơn hàng mới',
    },
    {
      view: 'shop',
      title: 'Cửa hàng',
      desc: 'Trao đổi vé quay, phân vạn năng và hộp hạt giống.',
      icon: <Store className="w-5 h-5" />,
      accent: 'text-rose-700 dark:text-rose-400 bg-rose-500/12',
      hint: `${state.coin} xu`,
    },
    {
      view: 'task',
      title: 'Nhiệm vụ & Thành tựu',
      desc: 'Nhiệm vụ ngày, tuần và 50 thành tựu nâng bậc.',
      icon: <ClipboardCheck className="w-5 h-5" />,
      accent: 'text-lime-700 dark:text-lime-400 bg-lime-500/12',
      hint: readyAch > 0 ? `${readyAch} mới` : '50 mục',
    },
    {
      view: 'guide',
      title: 'Sách chăm cây',
      desc: 'Cẩm nang tưới nước, NPK và lai tạo 150 loài.',
      icon: <Award className="w-5 h-5" />,
      accent: 'text-amber-800 dark:text-amber-300 bg-amber-500/15',
      hint: `${booksOwned}/3 cuốn`,
    },
    {
      view: 'mix',
      title: 'Ủ phân NPK',
      desc: 'Phối trộn 4 phần cỏ, xương, vỏ chuối.',
      icon: <FlaskConical className="w-5 h-5" />,
      accent: 'text-teal-700 dark:text-teal-400 bg-teal-500/12',
      hint: readyBags > 0 ? `${readyBags} sẵn sàng` : `${state.bags.length} đang ủ`,
    },
    {
      view: 'puzzle',
      title: 'Giải đố & Mẹo',
      desc: 'Lật thẻ, đoán bóng cây và ghép công thức NPK.',
      icon: <Puzzle className="w-5 h-5" />,
      accent: 'text-indigo-700 dark:text-indigo-400 bg-indigo-500/12',
    },
    {
      view: 'help',
      title: 'Hướng dẫn',
      desc: 'Chế độ thử nhanh, giao diện sáng/tối & âm thanh.',
      icon: <HelpCircle className="w-5 h-5" />,
      accent: 'text-stone-700 dark:text-stone-300 bg-stone-500/12',
    },
  ];

  const showcaseIds =
    activePlots.length >= 3
      ? activePlots.slice(0, 3).map((p) => p!.id)
      : ['cachua', 'huongduong', 'dautay'];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] p-3 sm:p-4 shadow-[0_6px_0_var(--wood-dark)]">
        <div className="grid gap-5 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col">
            <SceneFrame sky={sky} className="flex-1 min-h-[220px] flex flex-col justify-end">
              <div className="flex items-end justify-center gap-1 sm:gap-3 px-2 pt-8">
                {showcaseIds.map((id) => (
                  <div key={id} className="flex-1 max-w-[175px] min-w-0">
                    <PlantArt id={id} sway className="w-full h-auto max-h-[210px]" />
                  </div>
                ))}
              </div>
            </SceneFrame>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4 p-2 sm:p-3">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[var(--mut)] font-medium">
                <span>Ngày {state.day + 1}</span>
                <span aria-hidden="true">·</span>
                <span>{Math.floor(((state.t % 24) + 24) % 24)}:00</span>
                <span aria-hidden="true">·</span>
                <span>{sky === 'night' && weather === 'nang' ? 'Đêm quang' : wInfo.name}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink)] leading-[1.15]">
                Khu vườn 150 loài cây &amp; Di truyền học
              </h1>
              <p className="text-sm text-[var(--mut)] leading-relaxed">
                {sky === 'night' && weather === 'nang'
                  ? 'Đêm yên tĩnh mát mẻ, cây đang nghỉ ngơi và giữ ẩm rất tốt.'
                  : wInfo.desc}{' '}
                Tiêu điểm quay thẻ hôm nay: <strong className="text-[var(--ink)]">{PLANTS[featuredId]?.n}</strong>.
              </p>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[var(--line)] tabular-nums">
                <div>
                  <div className="text-xl font-bold font-display text-[var(--ink)]">
                    {ownedCount}/{PLANT_IDS.length}
                  </div>
                  <div className="text-xs text-[var(--mut)]">Bộ sưu tập</div>
                </div>
                <div>
                  <div className="text-xl font-bold font-display text-[var(--ink)]">
                    {activePlots.length}/{state.plots.length}
                  </div>
                  <div className="text-xs text-[var(--mut)]">Luống đất</div>
                </div>
                <div>
                  <div className="text-xl font-bold font-display text-[var(--ink)]">
                    {Object.values(state.achClaimed).reduce((a, b) => a + b, 0)}
                  </div>
                  <div className="text-xs text-[var(--mut)]">Bậc thành tựu</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => onNavigate('garden')}
                  className="btn-tactile flex-1 min-w-[140px] px-5 py-2.5 rounded-xl bg-[var(--green)] text-white font-semibold text-sm shadow-[0_4px_0_var(--green-dark)] hover:brightness-105 whitespace-nowrap cursor-pointer"
                >
                  Vào khu vườn
                </button>
                {canCheckin ? (
                  <button
                    onClick={onClaimCheckin}
                    className="btn-tactile flex-1 min-w-[140px] px-5 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-[0_4px_0_#b45309] hover:brightness-105 whitespace-nowrap cursor-pointer"
                  >
                    Điểm danh ngày {state.streak + 1}
                  </button>
                ) : (
                  <button
                    onClick={() => onNavigate('gacha')}
                    className="btn-tactile flex-1 min-w-[140px] px-5 py-2.5 rounded-xl bg-[var(--paper-alt)] text-[var(--ink)] font-semibold text-sm border border-[var(--line)] shadow-[0_4px_0_var(--line)] hover:brightness-98 whitespace-nowrap cursor-pointer"
                  >
                    Quay thẻ ({state.tk} vé)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-[var(--ink)]">Hoạt động trong vườn</h2>
          <span className="text-xs text-[var(--mut)]">
            {state.afk.enabled
              ? 'Treo máy (AFK) đang chạy'
              : state.fast
                ? 'Chế độ thử nhanh: 1 phút = 1 ngày'
                : 'Cập nhật theo thời gian thực'}
          </span>
        </div>

        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {menuCards.map((item) => (
            <button
              key={item.view}
              onClick={() => onNavigate(item.view)}
              className="btn-tactile text-left rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] hover:border-[var(--wood)] flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl ${item.accent}`}>
                  {item.icon}
                </span>
                {item.hint && (
                  <span className="text-xs font-semibold text-[var(--mut)] tabular-nums whitespace-nowrap">
                    {item.hint}
                  </span>
                )}
              </div>
              <div>
                <div className="font-display font-bold text-base text-[var(--ink)] leading-snug">
                  {item.title}
                </div>
                <p className="text-xs text-[var(--mut)] mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
