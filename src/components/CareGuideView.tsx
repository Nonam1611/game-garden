import React, { useMemo, useState } from 'react';
import { BookOpen, Cloud, CloudDrizzle, CloudFog, CloudRain, CloudSun, Dna, Droplets, Flame, FlaskConical, Lock, Search, ShoppingBasket, Sun, Wind } from 'lucide-react';
import {
  BREED_RECIPES,
  CARE_BOOKS,
  MATERIALS,
  MATERIAL_KEYS,
  PLANT_IDS,
  PLANTS,
  TIERS,
  TRAITS,
  WEATHER_INFO,
} from '../game/data';
import { formatRecipe, getWeatherForecast } from '../game/engine';
import type { CareBookDef, GameState, ViewKey } from '../game/types';

interface CareGuideViewProps {
  state: GameState;
  onNavigate: (view: ViewKey) => void;
}

export const CareGuideView: React.FC<CareGuideViewProps> = ({ state, onNavigate }) => {
  const [tab, setTab] = useState<CareBookDef['id']>('water_weather');
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState(-1);

  const forecast = getWeatherForecast(state.t);
  const ownedCount = CARE_BOOKS.filter((b) => state.books[b.id]).length;
  const activeBook = CARE_BOOKS.find((b) => b.id === tab)!;
  const unlocked = Boolean(state.books[tab]);

  const filteredPlants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLANT_IDS.filter((id) => {
      const def = PLANTS[id];
      if (tierFilter !== -1 && def.tier !== tierFilter) return false;
      if (q && !def.n.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => PLANTS[a].tier - PLANTS[b].tier || PLANTS[a].n.localeCompare(PLANTS[b].n, 'vi'));
  }, [query, tierFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)] flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[var(--green)]" />
            Sách hướng dẫn chăm sóc cây ({ownedCount}/3)
          </h2>
          <p className="text-sm text-[var(--mut)]">
            Tra cứu lịch tưới nước, dự báo thời tiết, công thức phân NPK và bí kíp lai giống cho đủ {PLANT_IDS.length} loài cây.
          </p>
        </div>
        {ownedCount < 3 && (
          <button
            onClick={() => onNavigate('market')}
            className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] cursor-pointer"
          >
            <ShoppingBasket className="w-4 h-4" />
            Mua thêm sách tại Chợ quê
          </button>
        )}
      </div>

      {/* Book Selector Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        {CARE_BOOKS.map((book) => {
          const isOwned = Boolean(state.books[book.id]);
          return (
            <button
              key={book.id}
              onClick={() => setTab(book.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === book.id
                  ? 'bg-[var(--green)] text-white'
                  : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              {!isOwned && <Lock className="w-3.5 h-3.5" />}
              {book.title.split(':')[0]}
            </button>
          );
        })}
      </div>

      {!unlocked ? (
        <section className="rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--paper)] p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-display font-bold text-xl text-[var(--ink)]">{activeBook.title}</h3>
          <p className="text-sm text-[var(--mut)] max-w-lg mx-auto">{activeBook.desc}</p>
          <button
            onClick={() => onNavigate('market')}
            className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold shadow-[0_4px_0_#b45309] cursor-pointer"
          >
            <ShoppingBasket className="w-4 h-4" />
            Đến Chợ quê mua ({activeBook.price} xu)
          </button>
        </section>
      ) : (
        <div className="space-y-5">
          {/* Volume 1: Water & Weather */}
          {tab === 'water_weather' && (
            <>
              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-sky-600" />
                  Dự báo thời tiết 24 giờ tới
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {forecast.map((f, i) => {
                    const info = WEATHER_INFO[f.weather];
                    const Icon =
                      f.weather === 'mua'
                        ? CloudRain
                        : f.weather === 'mua_nhe'
                          ? CloudDrizzle
                          : f.weather === 'suong_mu'
                            ? CloudFog
                            : f.weather === 'gio_mat'
                              ? Wind
                              : f.weather === 'may'
                                ? Cloud
                                : f.weather === 'nang_nhe'
                                  ? CloudSun
                                  : f.weather === 'gat'
                                    ? Flame
                                    : Sun;
                    return (
                      <div
                        key={i}
                        className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs text-[var(--mut)]">
                          <span className="font-semibold">{f.hourLabel}</span>
                          <Icon className="w-4 h-4 text-[var(--wood)]" />
                        </div>
                        <div className="font-display font-bold text-base text-[var(--ink)]">
                          {info.name}
                        </div>
                        <div className="text-[11px] text-[var(--mut)] tabular-nums">
                          {info.rainGain && info.rainGain > 0
                            ? `Tự tăng độ ẩm +${info.rainGain}%/giờ`
                            : `Tốc độ khô: x${info.dryMult}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display font-bold text-lg text-[var(--ink)]">
                    Nhu cầu tưới nước ({PLANT_IDS.length} loài cây)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[var(--mut)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Tìm tên cây..."
                        className="pl-8 pr-3 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs"
                      />
                    </div>
                    <select
                      value={tierFilter}
                      onChange={(e) => setTierFilter(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold"
                    >
                      <option value={-1}>Mọi cấp</option>
                      {TIERS.map((t) => (
                        <option key={t.index} value={t.index}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--line)] text-[var(--mut)]">
                        <th className="py-2 pr-3 font-semibold">Loài cây</th>
                        <th className="py-2 px-2 font-semibold">Cấp</th>
                        <th className="py-2 px-2 font-semibold">Thời gian lớn</th>
                        <th className="py-2 px-2 font-semibold">Mức tiêu thụ nước</th>
                        <th className="py-2 pl-2 font-semibold">Lưu ý chăm sóc</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPlants.map((id) => {
                        const p = PLANTS[id];
                        const waterLabel =
                          p.water >= 3 ? 'Ưa ẩm nhiều' : p.water === 2 ? 'Trung bình' : 'Chịu hạn tốt';
                        return (
                          <tr key={id} className="border-b border-[var(--line)]/60">
                            <td className="py-2 pr-3 font-semibold text-[var(--ink)] whitespace-nowrap">{p.n}</td>
                            <td className="py-2 px-2 font-semibold whitespace-nowrap" style={{ color: TIERS[p.tier].color }}>
                              {TIERS[p.tier].name}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap">{p.days} ngày</td>
                            <td className="py-2 px-2 whitespace-nowrap">{waterLabel} ({p.water * 30}%/ngày)</td>
                            <td className="py-2 pl-2 text-[var(--mut)]">{p.tip}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* Volume 2: NPK Compost Handbook */}
          {tab === 'npk_compost' && (
            <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-teal-600" />
                    Bảng công thức phân NPK chuẩn
                  </h3>
                  <p className="text-xs text-[var(--mut)]">
                    Bón đúng tỉ lệ 4 phần giúp cây tăng trưởng vọt +1.1 ngày và hồi sức khỏe (+0.8 tim).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[var(--mut)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Tìm tên cây..."
                      className="pl-8 pr-3 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs"
                    />
                  </div>
                  <select
                    value={tierFilter}
                    onChange={(e) => setTierFilter(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold"
                  >
                    <option value={-1}>Mọi cấp</option>
                    {TIERS.map((t) => (
                      <option key={t.index} value={t.index}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPlants.map((id) => {
                  const p = PLANTS[id];
                  return (
                    <div
                      key={id}
                      className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--ink)] truncate">{p.n}</div>
                        <div className="text-[var(--mut)]">{formatRecipe(p.mix)}</div>
                      </div>
                      <span className="font-bold tabular-nums text-[var(--ink)] shrink-0">
                        {MATERIAL_KEYS.map((k) => `${MATERIALS[k].short}${p.mix[k]}`).join('-')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Volume 3: Genetics & Crossbreeding Almanac */}
          {tab === 'genetics_breed' && (
            <div className="space-y-5">
              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
                  <Dna className="w-5 h-5 text-purple-600" />
                  Cẩm nang 8 đặc tính di truyền (4 trội · 4 lặn)
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {TRAITS.map((tr) => (
                    <div
                      key={tr.index}
                      className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 text-xs space-y-1"
                    >
                      <div className="font-semibold text-[var(--ink)] flex justify-between">
                        <span>{tr.name} ({tr.code})</span>
                        <span className="text-[var(--mut)]">Gen {tr.geneType}</span>
                      </div>
                      <p className="text-[var(--mut)]">{tr.summary} ({tr.effectPerLevel}/cấp).</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">
                  Toàn bộ 30 công thức lai tạo bí ẩn
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {BREED_RECIPES.map((rc) => (
                    <div
                      key={rc.id}
                      className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 space-y-1"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="font-bold text-[var(--ink)]">{PLANTS[rc.resultId]?.n}</span>
                        <span style={{ color: TIERS[PLANTS[rc.resultId]?.tier || 0].color }} className="font-semibold">
                          {TIERS[PLANTS[rc.resultId]?.tier || 0].name}
                        </span>
                      </div>
                      <div className="text-[var(--ink)] font-medium">
                        {PLANTS[rc.parentA]?.n} + {PLANTS[rc.parentB]?.n}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
