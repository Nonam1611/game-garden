import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Dna, Recycle, Search, Sprout, Swords, X } from 'lucide-react';
import {
  ELEMENT_META,
  getBatchLevelUpCost,
  getPlantBattleElement,
  getPlantBattleSkills,
  getPlantBattleStats,
  getPlantLevel,
  getPlantLevelBonuses,
  getPlantSkillLevels,
  getSkillUpgradeCost,
  MAX_PLANT_LEVEL,
  MAX_SKILL_LEVEL,
  SKILL_KIND_META,
} from '../game/battle';
import {
  BREAKTHROUGH_COSTS,
  EVOLUTION_COSTS,
  MATERIALS,
  MATERIAL_KEYS,
  MAX_BREAKTHROUGH,
  MAX_EVOLUTION,
  MAX_GENE_TOTAL,
  PLANT_IDS,
  PLANTS,
  RESOURCE_NAMES,
  SHARDS_PER_CARD,
  TIERS,
  TRAITS,
  WEATHER_INFO,
} from '../game/data';
import {
  formatRecipe,
  getBreakthroughLevel,
  getDroughtResist,
  getEvolutionStars,
  getGeneTotal,
  getGrowthSpeed,
  getHealthDecayMult,
  getResourceAmount,
  getSellPrice,
  getSkyMode,
  getSpecialTraitForPlant,
  getTraitLevels,
  getUpgradeCost,
  hasEnoughCost,
  pickSpecialTraitForSpecies,
} from '../game/engine';
import type { GameState, ResourceKey } from '../game/types';
import { EssenceIcon, ResourceIcon, StarBadgeIcon } from './Icons';
import { PlantArt, SceneFrame } from './SceneFrame';

interface BookViewProps {
  state: GameState;
  onUpgradeTrait: (plantId: string, traitIdx: number) => void;
  onUpgradeLevel: (plantId: string, steps: number) => void;
  onUpgradeSkill: (plantId: string, skillIdx: number) => void;
  onRecycleDup: (plantId: string, qty: number) => void;
  onQuickSow: (plantId: string) => void;
  onCraftShards: (plantId: string) => void;
  onBreakthrough: (plantId: string) => void;
  onEvolution: (plantId: string) => void;
}

const PAGE_SIZE = 30;

export const BookView: React.FC<BookViewProps> = ({
  state,
  onUpgradeTrait,
  onUpgradeLevel,
  onUpgradeSkill,
  onRecycleDup,
  onQuickSow,
  onCraftShards,
  onBreakthrough,
  onEvolution,
}) => {
  const [tierFilter, setTierFilter] = useState<number>(-1);
  const [ownedOnly, setOwnedOnly] = useState<'all' | 'owned' | 'locked' | 'shards' | 'max40' | 'evolved'>('all');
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
      const shardCnt = state.shards?.[id] || 0;
      const geneTotal = isOwned ? getGeneTotal(state, id) : 0;
      const evo = getEvolutionStars(state, id);
      if (tierFilter !== -1 && def.tier !== tierFilter) return false;
      if (ownedOnly === 'owned' && !isOwned) return false;
      if (ownedOnly === 'locked' && isOwned) return false;
      if (ownedOnly === 'shards' && shardCnt <= 0) return false;
      if (ownedOnly === 'max40' && geneTotal < MAX_GENE_TOTAL) return false;
      if (ownedOnly === 'evolved' && evo <= 0 && getBreakthroughLevel(state, id) <= 0) return false;
      if (q && !def.n.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => PLANTS[a].tier - PLANTS[b].tier || PLANTS[a].n.localeCompare(PLANTS[b].n, 'vi'));
  }, [query, tierFilter, ownedOnly, state]);

  const visibleIds = useMemo(
    () => filteredIds.slice(0, visibleCount),
    [filteredIds, visibleCount]
  );

  const selDef = selectedId ? PLANTS[selectedId] : null;
  const selOwned = selectedId ? Boolean(state.lv[selectedId]) : false;
  const selLevels = selectedId ? getTraitLevels(state, selectedId) : [0, 0, 0, 0, 0, 0, 0, 0];
  const selDups = selectedId ? state.dup[selectedId] || 0 : 0;
  const selShards = selectedId ? state.shards?.[selectedId] || 0 : 0;
  const selGeneTotal = selectedId && selOwned ? getGeneTotal(state, selectedId) : 0;
  const selBt = selectedId ? getBreakthroughLevel(state, selectedId) : 0;
  const selEvo = selectedId ? getEvolutionStars(state, selectedId) : 0;
  const selSpecialTrait = selectedId
    ? getSpecialTraitForPlant(state, selectedId) || pickSpecialTraitForSpecies(selectedId)
    : null;
  const selPlantLv = selectedId ? getPlantLevel(state, selectedId) : 1;
  const selSkillLvs = selectedId ? getPlantSkillLevels(state, selectedId) : ([1, 1, 1, 1] as [number, number, number, number]);
  const selLvBonus = getPlantLevelBonuses(selPlantLv);
  const selBattleEl = selectedId ? getPlantBattleElement(selectedId) : 'Mộc';
  const selBattleStats = selectedId
    ? getPlantBattleStats(selectedId, selPlantLv, selLevels as [number, number, number, number, number, number, number, number], selBt, selEvo, selSkillLvs)
    : null;
  const selBattleSkills = selectedId ? getPlantBattleSkills(selectedId, selSkillLvs) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)] tabular-nums">
            Sổ cây &amp; Tiến hoá ({ownedCount}/{PLANT_IDS.length})
          </h2>
          <p className="text-sm text-[var(--mut)]">
            Sưu tầm {PLANT_IDS.length} loài qua {TIERS.length} bậc hiếm. Đạt 40/40 gen để Đột phá 3 lần rồi Tiến hoá tối đa 5 sao.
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
            placeholder={`Tìm trong ${PLANT_IDS.length} loài...`}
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

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
          {([
            ['all', 'Mọi thẻ'],
            ['owned', 'Đã có'],
            ['locked', 'Chưa mở'],
            ['shards', 'Có mảnh'],
            ['max40', 'Gen 40/40'],
            ['evolved', 'Đột phá/★'],
          ] as const).map(([k, label]) => (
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
          const shards = state.shards?.[id] || 0;
          const bt = getBreakthroughLevel(state, id);
          const evo = getEvolutionStars(state, id);
          const canUpgradeAny = owned && levels.some((lv) => lv < 5 && dups >= getUpgradeCost(lv));
          const canCraft = shards >= SHARDS_PER_CARD;

          return (
            <button
              key={id}
              onClick={() => setSelectedId(id)}
              style={{ borderColor: owned || canCraft ? tier.color : undefined }}
              className={`btn-tactile text-left rounded-2xl bg-[var(--paper)] border-2 p-2.5 flex flex-col gap-2 cursor-pointer relative overflow-hidden ${
                def.tier === 6 ? 'tier-card-6' : ''
              } ${owned ? 'shadow-[0_3px_0_var(--line)]' : canCraft ? 'shadow-[0_3px_0_var(--line)]' : 'border-[var(--line)] opacity-85'}`}
            >
              <div className="h-28 w-full flex items-center justify-center bg-[var(--paper-alt)]/80 rounded-xl p-1.5 relative">
                <PlantArt id={id} locked={!owned} className="w-full h-full" />
                {owned && evo > 0 && (
                  <div className="absolute top-1 left-1 flex items-center gap-0.5 bg-black/45 px-1.5 py-0.5 rounded-md">
                    {Array.from({ length: evo }).map((_, sIdx) => (
                      <StarBadgeIcon key={sIdx} className="w-3 h-3" />
                    ))}
                  </div>
                )}
                {owned && (
                  <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums">
                    Lv.{getPlantLevel(state, id)}
                  </div>
                )}
              </div>

              <div className="space-y-0.5 px-0.5">
                <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                  {owned || shards > 0 ? def.n : '???'}
                </div>
                <div className="flex items-center justify-between text-[11px] gap-1">
                  <span className="font-semibold" style={{ color: tier.color }}>
                    {tier.name}
                  </span>
                  {owned ? (
                    <span className="text-[var(--mut)] tabular-nums">
                      {bt > 0 ? `ĐP${bt} · ` : ''}{totalLv}/40
                    </span>
                  ) : (
                    <span className="text-[var(--mut)] tabular-nums">{def.days}d</span>
                  )}
                </div>
                {canCraft ? (
                  <div className="text-[11px] font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                    Đủ mảnh ghép ({shards}/{SHARDS_PER_CARD})
                  </div>
                ) : shards > 0 ? (
                  <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300 tabular-nums">
                    Mảnh thẻ: {shards}/{SHARDS_PER_CARD}
                  </div>
                ) : owned && (dups > 0 || canUpgradeAny) ? (
                  <div
                    className={`text-[11px] font-semibold tabular-nums ${
                      canUpgradeAny ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--mut)]'
                    }`}
                  >
                    {canUpgradeAny ? `Nâng được (${dups} thẻ)` : `Thẻ dư: ${dups}`}
                  </div>
                ) : null}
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
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-extrabold font-display text-[var(--ink)]">
                    {selOwned || selShards > 0 ? selDef.n : 'Loài cây chưa mở khóa'}
                  </h3>
                  <span className="text-sm font-semibold" style={{ color: TIERS[selDef.tier].color }}>
                    {TIERS[selDef.tier].name}
                  </span>
                  {selOwned && selEvo > 0 && (
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: selEvo }).map((_, idx) => (
                        <StarBadgeIcon key={idx} className="w-4 h-4" />
                      ))}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--mut)] tabular-nums">
                  {selOwned
                    ? `Gốc ${selDef.days} ngày · Thực tế ${(selDef.days / getGrowthSpeed(state, selectedId)).toFixed(1)} ngày · Gen ${selGeneTotal}/${MAX_GENE_TOTAL} · Đột phá ${selBt}/${MAX_BREAKTHROUGH}`
                    : `Thời gian trồng ${selDef.days} ngày · Tỉ lệ quay ${TIERS[selDef.tier].rate}% · Mảnh ${selShards}/${SHARDS_PER_CARD}`}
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
                  <div>
                    Khí hậu ưa thích:{' '}
                    <strong className="text-teal-700 dark:text-teal-400">
                      {(selDef.preferredWeathers || ['nang_nhe']).map((wk) => WEATHER_INFO[wk].name).join(', ')}
                    </strong>
                    {selDef.harshWeathers && selDef.harshWeathers.length > 0 && (
                      <>
                        {' · '}Kỵ:{' '}
                        <span className="text-rose-700 dark:text-rose-400 font-medium">
                          {selDef.harshWeathers.map((wk) => WEATHER_INFO[wk].name).join(', ')}
                        </span>
                      </>
                    )}
                  </div>
                  {selOwned && (
                    <div>
                      Tốc độ lớn: <strong className="text-emerald-700 dark:text-emerald-400">{Math.round(getGrowthSpeed(state, selectedId) * 100)}%</strong> · Khô chậm:{' '}
                      <strong className="text-[var(--ink)]">{Math.round((1 - getDroughtResist(state, selectedId)) * 100)}%</strong> · Kháng bệnh:{' '}
                      <strong className="text-[var(--ink)]">{Math.round((1 - getHealthDecayMult(state, selectedId)) * 100)}%</strong>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {selShards >= SHARDS_PER_CARD && (
                    <button
                      onClick={() => onCraftShards(selectedId)}
                      className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold shadow-[0_3px_0_#0369a1] cursor-pointer"
                    >
                      Ghép thẻ từ mảnh ({selShards}/{SHARDS_PER_CARD})
                    </button>
                  )}
                  {selOwned && (
                    <>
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
                    </>
                  )}
                </div>
              </div>
            </div>

            {selOwned && (
              <div className="pt-3 border-t border-[var(--line)] space-y-3">
                {/* Plant Level 1 -> 100 Panel */}
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                        <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
                        Cấp độ cây (Lv.{selPlantLv}/{MAX_PLANT_LEVEL})
                      </div>
                      <p className="text-xs text-[var(--mut)] tabular-nums">
                        +{selLvBonus.sellPct}% giá bán · +{selLvBonus.growthPct}% tốc độ lớn · +{selLvBonus.extraYieldPct}% thu hoạch thêm
                      </p>
                    </div>
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                      Lực chiến: {selBattleStats?.power.toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-[var(--line)] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all"
                      style={{ width: `${(selPlantLv / MAX_PLANT_LEVEL) * 100}%` }}
                    />
                  </div>

                  {selPlantLv < MAX_PLANT_LEVEL ? (
                    <div className="flex flex-wrap gap-2">
                      {[1, 5, 10].map((step) => {
                        const batch = getBatchLevelUpCost(selPlantLv, step, selDef.tier);
                        if (batch.steps === 0) return null;
                        const canAfford = state.coin >= batch.coin && state.essence >= batch.essence;
                        return (
                          <button
                            key={step}
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onUpgradeLevel(selectedId, batch.steps)}
                            className="btn-tactile flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-40 cursor-pointer flex flex-col items-center gap-0.5 tabular-nums"
                          >
                            <span>+{batch.steps} cấp → Lv.{batch.targetLevel}</span>
                            <span className="text-[10px] opacity-90 font-semibold">
                              {batch.coin.toLocaleString('vi-VN')} xu · {batch.essence} tinh chất
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      Đã đạt cấp độ tối đa Lv.100!
                    </div>
                  )}
                </div>

                {/* Breakthrough & 5-Star Evolution Panel */}
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-base text-[var(--ink)]">
                        Đột phá ({selBt}/{MAX_BREAKTHROUGH}) &amp; Tiến hoá ({selEvo}/{MAX_EVOLUTION} sao)
                      </div>
                      <p className="text-xs text-[var(--mut)]">
                        Đạt đủ gen 40/40 để Đột phá mở rộng thuộc tính hiện tại và thêm 1 thuộc tính đặc biệt. Đủ 3 lần Đột phá sẽ mở Tiến hoá (giữ nguyên độ hiếm {TIERS[selDef.tier].name}, tối đa 5 sao).
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: MAX_EVOLUTION }).map((_, idx) => (
                        <StarBadgeIcon key={idx} filled={idx < selEvo} className="w-4 h-4 text-[var(--line)]" />
                      ))}
                    </div>
                  </div>

                  {selSpecialTrait && (
                    <div className="text-xs text-[var(--ink)]">
                      Thuộc tính đặc biệt {selBt > 0 ? '(Đã kích hoạt)' : '(Dự kiến khi Đột phá 1)'}:{' '}
                      <strong style={{ color: selSpecialTrait.color }}>{selSpecialTrait.name}</strong> — {selSpecialTrait.desc}
                    </div>
                  )}

                  {selBt < MAX_BREAKTHROUGH ? (
                    (() => {
                      const cost = BREAKTHROUGH_COSTS[selBt];
                      const unlocked = selGeneTotal >= MAX_GENE_TOTAL;
                      const affordable = unlocked && hasEnoughCost(state, cost);
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--mut)] tabular-nums">
                            <span>Yêu cầu: Gen {selGeneTotal}/40</span>
                            {Object.entries(cost).map(([k, q]) => (
                              <span key={k} className="inline-flex items-center gap-1 text-[var(--ink)] font-medium">
                                <ResourceIcon type={k as ResourceKey} className="w-3.5 h-3.5" />
                                {q} {RESOURCE_NAMES[k as ResourceKey]}
                              </span>
                            ))}
                          </div>
                          <button
                            onClick={() => onBreakthrough(selectedId)}
                            disabled={!affordable}
                            className="btn-tactile px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-[0_3px_0_#92400e] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            {unlocked ? `Đột phá bậc ${selBt + 1}` : `Cần gen 40/40 (${selGeneTotal}/40)`}
                          </button>
                        </div>
                      );
                    })()
                  ) : selEvo < MAX_EVOLUTION ? (
                    (() => {
                      const cost = EVOLUTION_COSTS[selEvo];
                      const affordable = hasEnoughCost(state, cost);
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--mut)] tabular-nums">
                            <span>Lên {selEvo + 1} sao (+22% giá, +12% tốc độ):</span>
                            {Object.entries(cost).map(([k, q]) => (
                              <span key={k} className="inline-flex items-center gap-1 text-[var(--ink)] font-medium">
                                <ResourceIcon type={k as ResourceKey} className="w-3.5 h-3.5" />
                                {q} {RESOURCE_NAMES[k as ResourceKey]}
                              </span>
                            ))}
                          </div>
                          <button
                            onClick={() => onEvolution(selectedId)}
                            disabled={!affordable}
                            className="btn-tactile px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold shadow-[0_3px_0_#0369a1] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            Tiến hoá {selEvo + 1} sao
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      Đã đạt cực hạn Tiến hoá 5 sao!
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                    <Dna className="w-4 h-4 text-[var(--green)]" />
                    8 Đặc tính di truyền ({selGeneTotal}/40)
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

                {/* Phase 2 Battle Skills Preview + Upgrade Lv 1-10 */}
                {selBattleSkills && (
                  <div className="pt-3 border-t border-[var(--line)] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                        <Swords className="w-4 h-4 text-amber-600" />
                        Bộ 4 kĩ năng Chinh chiến (Nâng tối đa Lv.{MAX_SKILL_LEVEL})
                      </h4>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                        style={{ color: ELEMENT_META[selBattleEl].color, backgroundColor: ELEMENT_META[selBattleEl].bg }}
                      >
                        Hệ {selBattleEl}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {selBattleSkills.map((sk, sIdx) => {
                        const km = SKILL_KIND_META[sk.kind];
                        const curSkLv = selSkillLvs[sIdx];
                        const cost = getSkillUpgradeCost(sk.kind, curSkLv);
                        const ok = cost ? hasEnoughCost(state, cost) : false;
                        return (
                          <div key={sk.kind} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-2.5 flex flex-col justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ color: km.color, backgroundColor: km.bg }}>
                                  {km.label} · Lv.{curSkLv}
                                </span>
                                <span className="text-[10px] text-[var(--mut)] tabular-nums">
                                  {sk.kind === 'passive' ? 'Bị động' : `${sk.energyCost} NL · ${sk.cooldown} lượt`}
                                </span>
                              </div>
                              <div className="text-xs font-bold text-[var(--ink)]">{sk.name}</div>
                              <p className="text-[11px] text-[var(--mut)] leading-snug">{sk.desc}</p>
                            </div>
                            {cost ? (
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--line)]">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold tabular-nums">
                                  {Object.entries(cost).map(([rk, qty]) => {
                                    const have = getResourceAmount(state, rk as ResourceKey);
                                    return (
                                      <span
                                        key={rk}
                                        className={`inline-flex items-center gap-0.5 ${have >= (qty || 0) ? 'text-[var(--ink)]' : 'text-rose-600'}`}
                                        title={`${RESOURCE_NAMES[rk as ResourceKey]}: có ${have}`}
                                      >
                                        <ResourceIcon type={rk as ResourceKey} className="w-3 h-3" />
                                        {qty}
                                      </span>
                                    );
                                  })}
                                </div>
                                <button
                                  type="button"
                                  disabled={!ok}
                                  onClick={() => onUpgradeSkill(selectedId, sIdx)}
                                  className="btn-tactile px-2.5 py-1 rounded-lg bg-[var(--green)] text-white text-[10px] font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap"
                                >
                                  Lên Lv.{curSkLv + 1}
                                </button>
                              </div>
                            ) : (
                              <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                                Đã tối đa Lv.{MAX_SKILL_LEVEL}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
