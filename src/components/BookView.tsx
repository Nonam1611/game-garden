import React, { useMemo, useState } from 'react';
import { Dna, Recycle, Search, Sprout, X } from 'lucide-react';
import { MATERIALS, MATERIAL_KEYS, PLANT_IDS, PLANTS, TIERS, TRAITS } from '../game/data';
import {
  formatRecipe,
  getDroughtResist,
  getGrowthSpeed,
  getHealthDecayMult,
  getSellPrice,
  getSkyMode,
  getTraitLevels,
  getUpgradeCost,
} from '../game/engine';
import type { GameState } from '../game/types';
import { EssenceIcon } from './Icons';
import { PlantArt, SceneFrame } from './SceneFrame';

interface BookViewProps {
  state: GameState;
  onUpgradeTrait: (plantId: string, traitIdx: number) => void;
  onRecycleDup: (plantId: string, qty: number) => void;
  onQuickSow: (plantId: string) => void;
}

const PAGE_SIZE = 30;

export const BookView: React.FC<BookViewProps> = ({
  state,
  onUpgradeTrait,
  onRecycleDup,
  onQuickSow,
}) => {
  const [tierFilter, setTierFilter] = useState<number>(-1);
  const [ownedOnly, setOwnedOnly] = useState<'all' | 'owned' | 'locked'>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ownedCount = Object.keys(state.lv).length;
  const hasEmptyPlot = state.plots.some((p) => p === null);
  const sky = getSkyMode(state.t);

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLANT_IDS.filter((id) => {
      const def = PLANTS[id];
      const isOwned = Boolean(state.lv[id]);
      if (tierFilter !== -1 && def.tier !== tierFilter) return false;
      if (ownedOnly === 'owned' && !isOwned) return false;
      if (ownedOnly === 'locked' && isOwned) return false;
      if (q && !def.n.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => PLANTS[a].tier - PLANTS[b].tier || PLANTS[a].n.localeCompare(PLANTS[b].n, 'vi'));
  }, [query, tierFilter, ownedOnly, state.lv]);

  const visibleIds = useMemo(
    () => filteredIds.slice(0, visibleCount),
    [filteredIds, visibleCount]
  );

  const selDef = selectedId ? PLANTS[selectedId] : null;
  const selOwned = selectedId ? Boolean(state.lv[selectedId]) : false;
  const selLevels = selectedId ? getTraitLevels(state, selectedId) : [0, 0, 0, 0, 0, 0, 0, 0];
  const selDups = selectedId ? state.dup[selectedId] || 0 : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">
            Sổ cây &amp; 8 Gen di truyền ({ownedCount}/{PLANT_IDS.length})
          </h2>
          <p className="text-sm text-[var(--mut)]">
            Dùng thẻ trùng nâng cấp 4 gen trội và 4 gen lặn — mỗi cấp đều cộng thêm tốc độ phát triển.
          </p>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-4 h-4 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Tìm trong 150 loài..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
          <button
            onClick={() => {
              setTierFilter(-1);
              setVisibleCount(PAGE_SIZE);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
              tierFilter === -1 ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            Tất cả
          </button>
          {TIERS.map((t) => (
            <button
              key={t.index}
              onClick={() => {
                setTierFilter(t.index);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                tierFilter === t.index ? 'text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
              style={tierFilter === t.index ? { backgroundColor: t.color } : undefined}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
          {([['all', 'Mọi thẻ'], ['owned', 'Đã có'], ['locked', 'Chưa mở']] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => {
                setOwnedOnly(k);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                ownedOnly === k ? 'bg-[var(--wood)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {visibleIds.map((id) => {
          const def = PLANTS[id];
          const tier = TIERS[def.tier];
          const owned = Boolean(state.lv[id]);
          const levels = getTraitLevels(state, id);
          const totalLv = levels.reduce((a, b) => a + b, 0);
          const dups = state.dup[id] || 0;
          const canUpgradeAny = owned && levels.some((lv) => lv < 5 && dups >= getUpgradeCost(lv));

          return (
            <button
              key={id}
              onClick={() => setSelectedId(id)}
              style={{ borderColor: owned ? tier.color : undefined }}
              className={`btn-tactile text-left rounded-2xl bg-[var(--paper)] border-2 p-2.5 flex flex-col gap-2 cursor-pointer ${
                owned ? 'shadow-[0_3px_0_var(--line)]' : 'border-[var(--line)] opacity-80'
              }`}
            >
              <div className="h-28 w-full flex items-center justify-center bg-[var(--paper-alt)] rounded-xl p-1.5">
                <PlantArt id={id} locked={!owned} className="w-full h-full" />
              </div>

              <div className="space-y-0.5 px-0.5">
                <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                  {owned ? def.n : '???'}
                </div>
                <div className="flex items-center justify-between text-[11px] gap-1">
                  <span className="font-semibold" style={{ color: tier.color }}>
                    {tier.name}
                  </span>
                  {owned ? (
                    <span className="text-[var(--mut)] tabular-nums">Gen {totalLv}/40</span>
                  ) : (
                    <span className="text-[var(--mut)]">{def.days}d</span>
                  )}
                </div>
                {owned && (dups > 0 || canUpgradeAny) && (
                  <div
                    className={`text-[11px] font-semibold tabular-nums ${
                      canUpgradeAny ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--mut)]'
                    }`}
                  >
                    {canUpgradeAny ? `Nâng được (${dups} thẻ)` : `Thẻ dư: ${dups}`}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {filteredIds.length > visibleCount && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-xs text-[var(--mut)] tabular-nums">
            Đang hiển thị {visibleIds.length} / {filteredIds.length} loài (tối ưu RAM)
          </p>
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="btn-tactile px-5 py-2.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-sm font-bold text-[var(--ink)] shadow-[0_3px_0_var(--line)] hover:border-[var(--green)] cursor-pointer"
          >
            Xem thêm {Math.min(PAGE_SIZE, filteredIds.length - visibleCount)} loài
          </button>
        </div>
      )}

      {filteredIds.length === 0 && (
        <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-8 text-center text-sm text-[var(--mut)]">
          Không tìm thấy cây phù hợp.
        </div>
      )}

      {/* Detail Modal */}
      {selectedId && selDef && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pop-bounce w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border-4 bg-[var(--paper)] p-5 shadow-2xl space-y-4"
            style={{ borderColor: selOwned ? TIERS[selDef.tier].color : 'var(--wood)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl font-extrabold font-display text-[var(--ink)]">
                    {selOwned ? selDef.n : 'Loài cây chưa mở khóa'}
                  </h3>
                  <span className="text-sm font-semibold" style={{ color: TIERS[selDef.tier].color }}>
                    {TIERS[selDef.tier].name}
                  </span>
                </div>
                <p className="text-xs text-[var(--mut)] tabular-nums">
                  {selOwned
                    ? `Gốc ${selDef.days} ngày · Thực tế ${(selDef.days / getGrowthSpeed(state, selectedId)).toFixed(1)} ngày`
                    : `Thời gian trồng ${selDef.days} ngày · Tỉ lệ quay ${TIERS[selDef.tier].rate}%`}
                </p>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="p-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-12 items-center">
              <div className="sm:col-span-4">
                <SceneFrame sky={sky} compact>
                  <PlantArt id={selectedId} locked={!selOwned} sway={selOwned} className="w-full h-[170px]" />
                </SceneFrame>
              </div>

              <div className="sm:col-span-8 space-y-2.5 text-sm">
                <p className="text-[var(--ink)] leading-relaxed">{selDef.tip}</p>
                <div className="text-xs text-[var(--mut)] space-y-1 tabular-nums">
                  <div>
                    Phân hợp:{' '}
                    <strong className="text-[var(--ink)]">
                      {formatRecipe(selDef.mix)} ({MATERIAL_KEYS.map((k) => `${MATERIALS[k].short}${selDef.mix[k]}`).join('-')})
                    </strong>
                  </div>
                  <div>
                    Giá bán ở Chợ quê: <strong className="text-[var(--ink)]">{getSellPrice(state, selectedId)} xu</strong>
                  </div>
                  {selOwned && (
                    <div>
                      Tốc độ lớn: <strong className="text-emerald-700 dark:text-emerald-400">{Math.round(getGrowthSpeed(state, selectedId) * 100)}%</strong> · Khô chậm:{' '}
                      <strong className="text-[var(--ink)]">{Math.round((1 - getDroughtResist(state, selectedId)) * 100)}%</strong> · Kháng bệnh:{' '}
                      <strong className="text-[var(--ink)]">{Math.round((1 - getHealthDecayMult(state, selectedId)) * 100)}%</strong>
                    </div>
                  )}
                </div>

                {selOwned && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => {
                        onQuickSow(selectedId);
                        setSelectedId(null);
                      }}
                      disabled={!hasEmptyPlot}
                      className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-semibold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer"
                    >
                      <Sprout className="w-4 h-4" />
                      {hasEmptyPlot ? 'Gieo vào ô trống' : 'Vườn đã kín luống đất'}
                    </button>

                    {selDups > 0 && (
                      <button
                        onClick={() => onRecycleDup(selectedId, 1)}
                        className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600/12 border border-purple-500/35 text-purple-800 dark:text-purple-300 text-xs font-semibold cursor-pointer"
                      >
                        <Recycle className="w-3.5 h-3.5" />
                        Tách 1 thẻ → +{TIERS[selDef.tier].recycleEssence}
                        <EssenceIcon className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {selOwned && (
              <div className="pt-3 border-t border-[var(--line)] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                    <Dna className="w-4 h-4 text-[var(--green)]" />
                    8 Đặc tính di truyền (4 trội · 4 lặn)
                  </h4>
                  <span className="text-xs font-bold text-[var(--ink)] tabular-nums">
                    Thẻ trùng hiện có: {selDups}
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {TRAITS.map((tr) => {
                    const lv = selLevels[tr.index];
                    const need = getUpgradeCost(lv);
                    const isMax = lv >= 5;
                    const canUp = !isMax && selDups >= need;
                    const alleleLabel =
                      tr.geneType === 'trội'
                        ? lv >= 3 ? `${tr.code}${tr.code}` : `${tr.code}${tr.code.toLowerCase()}`
                        : lv >= 3 ? `${tr.code}${tr.code}` : `${tr.code.toUpperCase()}${tr.code}`;

                    return (
                      <div
                        key={tr.index}
                        className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[var(--ink)]">
                              {tr.name} ({alleleLabel})
                            </span>
                            <span className="text-[11px] text-[var(--mut)] font-medium">
                              Gen {tr.geneType} · {lv}/5
                            </span>
                          </div>
                          <p className="text-xs text-[var(--mut)]">
                            {tr.effectPerLevel} (+2.5% tốc độ lớn).
                          </p>
                          <div className="flex gap-1 pt-0.5">
                            {[0, 1, 2, 3, 4].map((step) => (
                              <span
                                key={step}
                                className={`h-1.5 flex-1 rounded-full ${
                                  step < lv ? 'bg-[var(--green)]' : 'bg-[var(--line)]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <button
                          onClick={() => onUpgradeTrait(selectedId, tr.index)}
                          disabled={!canUp}
                          className="btn-tactile w-full py-1.5 rounded-lg bg-[var(--green)] text-white text-xs font-semibold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-40 cursor-pointer tabular-nums"
                        >
                          {isMax ? 'Đã đạt tối đa' : `Nâng cấp (${need} thẻ)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
