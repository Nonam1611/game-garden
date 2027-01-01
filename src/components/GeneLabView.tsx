import React, { useState } from 'react';
import { BookOpen, Dna, Sparkles } from 'lucide-react';
import { BREED_COST, BREED_RECIPES, PLANTS, TIERS, TRAITS } from '../game/data';
import { findRecipeForParents, getTraitLevels } from '../game/engine';
import type { GameState, ViewKey } from '../game/types';
import { CoinIcon, DropIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface GeneLabViewProps {
  state: GameState;
  lastBreed: {
    resultId: string;
    isNew: boolean;
    isRecipe: boolean;
    bonusTraitUp?: number;
  } | null;
  onBreed: (parentA: string, parentB: string) => void;
  onNavigate?: (view: ViewKey) => void;
}

export const GeneLabView: React.FC<GeneLabViewProps> = ({
  state,
  lastBreed,
  onBreed,
  onNavigate,
}) => {
  const ownedIds = Object.keys(state.lv).sort(
    (a, b) => PLANTS[b].tier - PLANTS[a].tier || PLANTS[a].n.localeCompare(PLANTS[b].n, 'vi')
  );
  const [parentA, setParentA] = useState<string>(ownedIds[0] || 'raumuong');
  const [parentB, setParentB] = useState<string>(ownedIds[1] || ownedIds[0] || 'cachua');

  const safeA = PLANTS[parentA] ? parentA : ownedIds[0];
  const safeB = PLANTS[parentB] ? parentB : ownedIds[1] || ownedIds[0];
  const lvA = getTraitLevels(state, safeA);
  const lvB = getTraitLevels(state, safeB);
  const matchingRecipe = safeA !== safeB ? findRecipeForParents(safeA, safeB) : undefined;
  const isDiscovered = matchingRecipe && state.discoveredRecipes.includes(matchingRecipe.id);
  const canAfford = state.coin >= BREED_COST.coin && state.water >= BREED_COST.water;

  const avgTier = (PLANTS[safeA].tier + PLANTS[safeB].tier) / 2;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Phòng di truyền &amp; Lai giống</h2>
          <p className="text-sm text-[var(--mut)]">
            Kết hợp 2 loài cây đã sở hữu để khám phá {BREED_RECIPES.length} công thức lai đặc biệt và di truyền {TRAITS.length} đặc tính gen.
          </p>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('guide')}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-bold text-[var(--ink)] shadow-[0_2px_0_var(--line)] cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[var(--green)]" />
            Sổ tay chăm sóc
          </button>
        )}
      </div>

      {/* Genetics Explanation Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TRAITS.map((tr) => (
          <div
            key={tr.index}
            className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-3.5 space-y-1"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-[var(--ink)]">{tr.name}</span>
              <span className="text-xs font-medium text-[var(--mut)]">
                Gen {tr.geneType} ({tr.code})
              </span>
            </div>
            <p className="text-xs text-[var(--mut)] leading-relaxed">
              Mỗi cấp {tr.effectPerLevel}. {tr.summary}
            </p>
          </div>
        ))}
      </div>

      {/* Crossbreeding Workbench */}
      <section className="rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_6px_0_var(--wood-dark)] p-5 space-y-5">
        <div className="grid gap-5 md:grid-cols-11 items-center">
          {/* Parent A */}
          <div className="md:col-span-4 space-y-2.5">
            <label className="text-xs font-semibold text-[var(--mut)] block">Cây bố / mẹ 1</label>
            <select
              value={safeA}
              onChange={(e) => setParentA(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
            >
              {ownedIds.map((id) => (
                <option key={id} value={id}>
                  {PLANTS[id].n} ({TIERS[PLANTS[id].tier].name})
                </option>
              ))}
            </select>
            <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex flex-col items-center gap-1">
              <PlantArt id={safeA} className="w-full h-32" />
              <div className="text-xs text-[var(--mut)] tabular-nums">
                Gen: {lvA.map((v, i) => `${TRAITS[i].code}${v}`).join(' · ')}
              </div>
            </div>
          </div>

          {/* Center Combine Indicator */}
          <div className="md:col-span-3 flex flex-col items-center justify-center text-center gap-2 py-2">
            <div className="w-12 h-12 rounded-2xl bg-purple-600/15 text-purple-700 dark:text-purple-300 flex items-center justify-center">
              <Dna className="w-6 h-6" />
            </div>
            {matchingRecipe ? (
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {isDiscovered
                  ? `Công thức chuẩn: ${PLANTS[matchingRecipe.resultId].n}`
                  : 'Cặp gen có công thức ẩn!'}
              </div>
            ) : (
              <div className="text-xs text-[var(--mut)] tabular-nums">
                Bậc dự kiến: ~{TIERS[Math.round(avgTier)].name} ({25 + Math.max(lvA[7], lvB[7]) * 5}% đột biến lên bậc cao)
              </div>
            )}
            <div className="flex items-center gap-3 text-xs font-semibold text-[var(--ink)] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <CoinIcon className="w-4 h-4" />
                {BREED_COST.coin}
              </span>
              <span className="inline-flex items-center gap-1">
                <DropIcon className="w-4 h-4" />
                {BREED_COST.water}
              </span>
            </div>
            <button
              onClick={() => onBreed(safeA, safeB)}
              disabled={!canAfford || safeA === safeB}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold shadow-[0_4px_0_#581c87] disabled:opacity-45 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Lai giống ngay
            </button>
            {safeA === safeB && (
              <span className="text-[11px] text-rose-600">Hãy chọn 2 loài khác nhau</span>
            )}
          </div>

          {/* Parent B */}
          <div className="md:col-span-4 space-y-2.5">
            <label className="text-xs font-semibold text-[var(--mut)] block">Cây bố / mẹ 2</label>
            <select
              value={safeB}
              onChange={(e) => setParentB(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
            >
              {ownedIds.map((id) => (
                <option key={id} value={id}>
                  {PLANTS[id].n} ({TIERS[PLANTS[id].tier].name})
                </option>
              ))}
            </select>
            <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex flex-col items-center gap-1">
              <PlantArt id={safeB} className="w-full h-32" />
              <div className="text-xs text-[var(--mut)] tabular-nums">
                Gen: {lvB.map((v, i) => `${TRAITS[i].code}${v}`).join(' · ')}
              </div>
            </div>
          </div>
        </div>

        {/* Last Breed Result */}
        {lastBreed && (
          <div className="pop-bounce rounded-xl bg-[var(--paper-alt)] border-2 border-purple-500/40 p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-24 h-24 shrink-0">
              <PlantArt id={lastBreed.resultId} className="w-full h-full" />
            </div>
            <div className="text-center sm:text-left space-y-1">
              <div className="text-xs font-semibold text-purple-700 dark:text-purple-300">
                {lastBreed.isRecipe ? 'Lai tạo công thức đặc biệt!' : 'Kết quả lai giống'}
              </div>
              <div className="text-xl font-extrabold font-display text-[var(--ink)]">
                {PLANTS[lastBreed.resultId].n}{' '}
                <span className="text-sm font-semibold" style={{ color: TIERS[PLANTS[lastBreed.resultId].tier].color }}>
                  ({TIERS[PLANTS[lastBreed.resultId].tier].name})
                </span>
              </div>
              <p className="text-xs text-[var(--mut)]">
                {lastBreed.isNew
                  ? 'Đã mở khóa thẻ cây mới trong Sổ cây!'
                  : `Nhận +${lastBreed.isRecipe ? 2 : 1} thẻ trùng dùng để nâng gen.`}
                {lastBreed.bonusTraitUp !== undefined &&
                  ` Gen ${TRAITS[lastBreed.bonusTraitUp].name} được thừa hưởng và tăng +1 cấp!`}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Discovery Journal */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-bold text-[var(--ink)]">
            Sổ công thức lai ({state.discoveredRecipes.length}/{BREED_RECIPES.length})
          </h3>
          <span className="text-xs text-[var(--mut)]">
            Đúng công thức nhận +15 tinh chất và 2 thẻ trùng (nếu đã có) · Gen Bất tử di truyền (h) tăng tỉ lệ thừa hưởng
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BREED_RECIPES.map((rc) => {
            const found = state.discoveredRecipes.includes(rc.id);
            const hasBoth = Boolean(state.lv[rc.parentA] && state.lv[rc.parentB]);
            return (
              <div
                key={rc.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2 ${
                  found
                    ? 'bg-[var(--paper)] border-emerald-500/45'
                    : 'bg-[var(--paper)] border-[var(--line)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[var(--ink)]">
                    {found ? PLANTS[rc.resultId].n : 'Giống lai bí ẩn'}
                  </span>
                  <span
                    className="text-[11px] font-semibold"
                    style={{ color: TIERS[PLANTS[rc.resultId].tier].color }}
                  >
                    {TIERS[PLANTS[rc.resultId].tier].name}
                  </span>
                </div>
                <p className="text-xs text-[var(--mut)]">
                  {found
                    ? `${PLANTS[rc.parentA].n} + ${PLANTS[rc.parentB].n}`
                    : `Gợi ý: ${rc.hint}`}
                </p>
                {hasBoth && !found && (
                  <button
                    onClick={() => {
                      setParentA(rc.parentA);
                      setParentB(rc.parentB);
                    }}
                    className="text-xs font-semibold text-purple-700 dark:text-purple-300 text-left hover:underline cursor-pointer"
                  >
                    Điền cặp bố mẹ này
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
