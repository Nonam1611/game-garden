import React, { useState } from 'react';
import { History, Sparkles, Store } from 'lucide-react';
import { PLANT_IDS, PLANTS, TIERS } from '../game/data';
import { getFeaturedPlantId, getSkyMode } from '../game/engine';
import type { GameState, PullResult, ViewKey } from '../game/types';
import { TicketIcon } from './Icons';
import { PlantArt, SceneFrame } from './SceneFrame';

interface GachaViewProps {
  state: GameState;
  lastResults: PullResult[];
  onRoll: (count: 1 | 10, featured: boolean) => void;
  onNavigate: (view: ViewKey) => void;
}

export const GachaView: React.FC<GachaViewProps> = ({
  state,
  lastResults,
  onRoll,
  onNavigate,
}) => {
  const [bannerMode, setBannerMode] = useState<'featured' | 'standard'>('featured');
  const [revealed, setRevealed] = useState<number[]>([]);
  const [showOdds, setShowOdds] = useState(false);

  const featuredId = getFeaturedPlantId(state.day);
  const featuredDef = PLANTS[featuredId];
  const featuredTier = TIERS[featuredDef.tier];
  const sky = getSkyMode(state.t);

  const handleRollClick = (count: 1 | 10) => {
    setRevealed([]);
    onRoll(count, bannerMode === 'featured');
    // For single pull, auto-reveal cleanly
    if (count === 1) {
      setTimeout(() => setRevealed([0]), 120);
    }
  };

  const revealCard = (idx: number) => {
    if (!revealed.includes(idx)) {
      setRevealed((prev) => [...prev, idx]);
    }
  };

  const revealAll = () => {
    setRevealed(lastResults.map((_, i) => i));
  };

  const allRevealed = lastResults.length > 0 && revealed.length >= lastResults.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Quay thẻ hạt giống</h2>
          <p className="text-sm text-[var(--mut)]">
            Sưu tầm đủ {PLANT_IDS.length} loài cây qua 6 cấp độ. Thẻ trùng dùng nâng cấp gen trội và gen lặn.
          </p>
        </div>

        {/* Banner Mode Switch */}
        <div className="flex items-center gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
          <button
            onClick={() => setBannerMode('featured')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              bannerMode === 'featured'
                ? 'bg-[var(--green)] text-white'
                : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            Tiêu điểm ngày
          </button>
          <button
            onClick={() => setBannerMode('standard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              bannerMode === 'standard'
                ? 'bg-[var(--green)] text-white'
                : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            Thường trực
          </button>
        </div>
      </div>

      {/* Main Banner Showcase */}
      <section className="rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_6px_0_var(--wood-dark)] p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <SceneFrame sky={sky} className="min-h-[210px] flex items-end justify-center relative mythic-shine">
              <PlantArt
                id={bannerMode === 'featured' ? featuredId : 'phale'}
                sway
                className="w-full max-w-[230px] h-auto"
              />
            </SceneFrame>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[var(--mut)] font-medium">
                <span>{bannerMode === 'featured' ? 'Tăng gấp đôi tỉ lệ trong bậc' : `Toàn bộ ${PLANT_IDS.length} loài cây`}</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: featuredTier.color }} className="font-semibold">
                  {bannerMode === 'featured' ? featuredTier.name : '6 cấp độ'}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--ink)]">
                {bannerMode === 'featured'
                  ? featuredDef.n
                  : 'Vòng quay vườn mầm cổ điển'}
              </h3>
              <p className="text-sm text-[var(--mut)] leading-relaxed">
                {bannerMode === 'featured'
                  ? `Khi quay trúng bậc ${featuredTier.name}, cơ hội nhận ${featuredDef.n} tăng gấp đôi.`
                  : 'Tỉ lệ chia đều cho mọi loài cây trong cùng một bậc hiếm.'}
              </p>
            </div>

            {/* Pity Progress Strip */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[var(--line)] tabular-nums">
              <div>
                <div className="text-sm font-bold text-sky-600 dark:text-sky-400">
                  {state.pityRare}/10
                </div>
                <div className="text-[11px] text-[var(--mut)]">Bảo hiểm Hiếm+</div>
              </div>
              <div>
                <div className="text-sm font-bold text-purple-600 dark:text-purple-400">
                  {state.pityEpic}/30
                </div>
                <div className="text-[11px] text-[var(--mut)]">Bảo hiểm Sử thi+</div>
              </div>
              <div>
                <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                  {state.pityLeg}/60
                </div>
                <div className="text-[11px] text-[var(--mut)]">Bảo hiểm H.Thoại+</div>
              </div>
            </div>

            {/* Roll Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => handleRollClick(1)}
                disabled={state.tk < 1}
                className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--green)] text-white text-sm font-bold shadow-[0_4px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <TicketIcon className="w-4 h-4" />
                Quay 1 (1 vé)
              </button>
              <button
                onClick={() => handleRollClick(10)}
                disabled={state.tk < 10}
                className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold shadow-[0_4px_0_#b45309] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Quay 10 (10 vé)
              </button>
              <button
                onClick={() => onNavigate('shop')}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--paper-alt)] text-[var(--ink)] border border-[var(--line)] text-sm font-semibold shadow-[0_3px_0_var(--line)] cursor-pointer whitespace-nowrap"
              >
                <Store className="w-4 h-4" />
                Đổi vé
              </button>
              <button
                onClick={() => setShowOdds((s) => !s)}
                className="text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)] underline underline-offset-4 px-2 py-1 cursor-pointer"
              >
                {showOdds ? 'Ẩn bảng tỉ lệ' : 'Xem tỉ lệ rơi'}
              </button>
            </div>
          </div>
        </div>

        {/* Drop Rates Table */}
        {showOdds && (
          <div className="mt-5 pt-4 border-t border-[var(--line)] grid gap-2 sm:grid-cols-3 lg:grid-cols-6 tabular-nums">
            {TIERS.map((tier) => {
              const count = PLANT_IDS.filter((id) => PLANTS[id].tier === tier.index).length;
              return (
                <div
                  key={tier.index}
                  className="rounded-xl p-2.5 border border-[var(--line)]"
                  style={{ backgroundColor: tier.bgSoft }}
                >
                  <div className="text-xs font-bold" style={{ color: tier.color }}>
                    {tier.name}
                  </div>
                  <div className="text-base font-extrabold font-display text-[var(--ink)]">
                    {tier.rate}%
                  </div>
                  <div className="text-[11px] text-[var(--mut)]">{count} loài cây</div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Pull Reveal Tray */}
      {lastResults.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[var(--ink)]">
              Kết quả vừa quay ({lastResults.length} thẻ)
            </h3>
            <div className="flex items-center gap-2">
              {!allRevealed && (
                <button
                  onClick={revealAll}
                  className="btn-tactile px-4 py-1.5 rounded-xl bg-[var(--green)] text-white text-xs font-semibold cursor-pointer"
                >
                  Lật tất cả
                </button>
              )}
              <button
                onClick={() => onNavigate('book')}
                className="btn-tactile px-4 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
              >
                Vào nâng cấp gen
              </button>
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-5">
            {lastResults.map((res, idx) => {
              const def = PLANTS[res.id];
              const tier = TIERS[res.tier];
              const isOpen = revealed.includes(idx);

              if (!isOpen) {
                return (
                  <button
                    key={`${res.ts}-${idx}`}
                    onClick={() => revealCard(idx)}
                    style={{ borderColor: tier.color }}
                    className="btn-tactile aspect-[3/4] rounded-2xl border-4 bg-[var(--paper-alt)] flex flex-col items-center justify-center gap-2 shadow-sm hover:scale-[1.02] cursor-pointer"
                  >
                    <TicketIcon className="w-9 h-9" />
                    <span className="text-xs font-semibold text-[var(--ink)]">Bấm để lật</span>
                  </button>
                );
              }

              return (
                <div
                  key={`${res.ts}-${idx}`}
                  style={{ borderColor: tier.color }}
                  className={`card-reveal relative overflow-hidden rounded-2xl border-4 bg-[var(--paper)] p-2.5 flex flex-col items-center text-center gap-1.5 ${
                    res.tier >= 4 ? 'mythic-shine' : ''
                  }`}
                >
                  <div className="w-full h-28 flex items-center justify-center">
                    <PlantArt id={res.id} className="w-full h-full" />
                  </div>
                  <div className="font-display font-bold text-sm text-[var(--ink)] leading-tight">
                    {def.n}
                  </div>
                  <div className="text-[11px] font-semibold" style={{ color: tier.color }}>
                    {tier.name}
                  </div>
                  <div
                    className={`text-[11px] font-semibold ${
                      res.isNew
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-[var(--mut)]'
                    }`}
                  >
                    {res.isNew ? 'Thẻ mới!' : 'Thẻ trùng +1'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Pull History */}
      {state.pullHistory.length > 0 && (
        <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
            <History className="w-4 h-4 text-[var(--mut)]" />
            Lịch sử quay gần đây
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {state.pullHistory.slice(0, 16).map((item, idx) => {
              const def = PLANTS[item.id];
              const tier = TIERS[item.tier];
              return (
                <span
                  key={`${item.ts}-${idx}`}
                  className="px-2.5 py-1 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] font-medium"
                  style={{ color: tier.color }}
                >
                  {def?.n} {item.isNew ? '★' : ''}
                </span>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
