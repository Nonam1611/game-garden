import React, { useState } from 'react';
import { Check, FlaskConical, Minus, Plus, Sparkles, Trash2, Zap } from 'lucide-react';
import {
  FERTILIZERS,
  FERTILIZER_KEYS,
  MATERIALS,
  MATERIAL_KEYS,
  PLANTS,
  RESOURCE_NAMES,
  SPECIAL_MATS,
  SPECIAL_MAT_KEYS,
} from '../game/data';
import { findMatchingPlants, formatRecipe, hasEnoughCost } from '../game/engine';
import { SOIL_TYPES, getPlotSoil } from '../game/ecosystem';
import type { FertilizerKey, GameState, MaterialKey, ResourceKey } from '../game/types';
import { ResourceIcon } from './Icons';

interface MixViewProps {
  state: GameState;
  onCompost: (recipe: Record<MaterialKey, number>) => void;
  onCraftFertilizer: (fertKey: FertilizerKey) => void;
  onSpeedUpBag: (bagId: string) => void;
  onDiscardBag: (bagId: string) => void;
}

export const MixView: React.FC<MixViewProps> = ({
  state,
  onCompost,
  onCraftFertilizer,
  onSpeedUpBag,
  onDiscardBag,
}) => {
  const [tab, setTab] = useState<'npk' | 'special'>('npk');
  const [mix, setMix] = useState<Record<MaterialKey, number>>({ co: 0, xuong: 0, chuoi: 0 });
  const total = mix.co + mix.xuong + mix.chuoi;
  const matchingIds = total === 4 ? findMatchingPlants(mix) : [];
  const activeGardenIds = [...new Set(state.plots.filter(Boolean).map((p) => p!.id))];

  const adjust = (key: MaterialKey, delta: number) => {
    setMix((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 0 || nextVal > state.m[key]) return prev;
      if (delta > 0 && prev.co + prev.xuong + prev.chuoi >= 4) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const applyGardenPreset = (plantId: string) => {
    const target = PLANTS[plantId].mix;
    const canAfford = MATERIAL_KEYS.every((k) => state.m[k] >= target[k]);
    if (!canAfford) return;
    setMix({ ...target });
  };

  const handleSubmit = () => {
    if (total !== 4) return;
    onCompost({ ...mix });
    setMix({ co: 0, xuong: 0, chuoi: 0 });
  };

  const totalSpecialFerts = FERTILIZER_KEYS.reduce(
    (sum, k) => sum + (state.fertilizers?.[k] || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Xưởng ủ &amp; Chế tạo phân bón</h2>
          <p className="text-sm text-[var(--mut)]">
            Ủ phân hữu cơ NPK 4 phần hoặc chế tạo phân hoá học, vi sinh, khoáng vi lượng và hữu cơ tinh chọn.
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
          <button
            onClick={() => setTab('npk')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              tab === 'npk' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Hữu cơ NPK
          </button>
          <button
            onClick={() => setTab('special')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums ${
              tab === 'special' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Phân chuyên dụng ({totalSpecialFerts})
          </button>
        </div>
      </div>

      {/* Special Materials Inventory Strip */}
      <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
        <span className="font-semibold text-[var(--mut)]">Nguyên liệu đặc biệt:</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {SPECIAL_MAT_KEYS.map((k) => (
            <span
              key={k}
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]"
              title={SPECIAL_MATS[k].desc}
            >
              <ResourceIcon type={k} className="w-4 h-4 shrink-0" />
              <span>{SPECIAL_MATS[k].name}:</span>
              <span style={{ color: SPECIAL_MATS[k].color }}>{state.specialMats?.[k] || 0}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Soil NPK Status vs Fertilizer Recipe Clarity Strip */}
      <div className="rounded-2xl bg-[var(--paper-alt)]/80 border border-[var(--line)] px-4 py-3 space-y-1.5 text-xs">
        <div className="font-semibold text-[var(--ink)]">
          Lưu ý phân biệt: Công thức 4 phần (Cỏ vụn · Bột xương · Vỏ chuối) là nguyên liệu ủ phân; còn N-P-K trong đất là chỉ số dinh dưỡng riêng của từng luống.
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[var(--mut)] tabular-nums">
          {state.plots.map((p, idx) => {
            if (!p) return null;
            const soil = getPlotSoil(state, idx);
            return (
              <span key={`soil-sum-${idx}`}>
                Ô #{idx + 1} ({PLANTS[p.id].n} · {SOIL_TYPES[soil.soilType].shortName}):{' '}
                <strong className="text-[var(--ink)]">
                  N{Math.round(soil.nitrogen)}-P{Math.round(soil.phosphorus)}-K{Math.round(soil.potassium)}
                </strong>{' '}
                · Màu mỡ {soil.fertility}% · pH {soil.pH.toFixed(1)}
              </span>
            );
          })}
        </div>
      </div>

      {tab === 'special' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {FERTILIZER_KEYS.map((key) => {
            const fert = FERTILIZERS[key];
            const owned = state.fertilizers?.[key] || 0;
            const affordable = hasEnoughCost(state, fert.cost);
            return (
              <section
                key={key}
                className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-11 h-11 rounded-xl flex items-center justify-center border border-[var(--line)] bg-[var(--paper-alt)] shrink-0"
                        style={{ color: fert.color }}
                      >
                        <ResourceIcon type={key} className="w-6 h-6" />
                      </span>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: fert.color }}>
                          {fert.category}
                        </div>
                        <h3 className="font-display font-bold text-base text-[var(--ink)] leading-tight">
                          {fert.name}
                        </h3>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[var(--ink)] tabular-nums whitespace-nowrap">
                      Đang có: {owned}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--mut)] leading-relaxed">{fert.desc}</p>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-[var(--ink)] tabular-nums pt-1 border-t border-[var(--line)]/60">
                    <span>+{fert.growthDays} ngày</span>
                    <span>+{fert.healthGain} sức khoẻ</span>
                    <span className={fert.moistBonus >= 0 ? 'text-sky-700 dark:text-sky-400' : 'text-amber-700 dark:text-amber-400'}>
                      {fert.moistBonus >= 0 ? `+${fert.moistBonus}%` : `${fert.moistBonus}%`} ẩm
                    </span>
                    {fert.cureThreat && (
                      <span className="text-emerald-700 dark:text-emerald-400">Trị sâu bệnh</span>
                    )}
                    <span className="text-purple-700 dark:text-purple-400">
                      +{fert.dropBonusPct}% rớt nguyên liệu
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[var(--line)]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tabular-nums">
                    <span className="text-[var(--mut)] font-medium">Cần:</span>
                    {Object.entries(fert.cost).map(([rk, qty]) => (
                      <span key={rk} className="inline-flex items-center gap-1 text-[var(--ink)]">
                        <ResourceIcon type={rk as ResourceKey} className="w-3.5 h-3.5" />
                        {qty} {RESOURCE_NAMES[rk as ResourceKey]}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => onCraftFertilizer(key)}
                    disabled={!affordable}
                    className="btn-tactile w-full py-2.5 rounded-xl bg-[var(--green)] text-white text-sm font-bold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-40 cursor-pointer"
                  >
                    {affordable ? 'Chế tạo +1 túi (dùng ngay)' : 'Chưa đủ nguyên liệu'}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Mixer Workbench */}
          <section className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
            {activeGardenIds.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--mut)]">Điền nhanh theo cây đang trồng:</div>
                <div className="flex flex-wrap gap-2">
                  {activeGardenIds.map((id) => {
                    const canAfford = MATERIAL_KEYS.every((k) => state.m[k] >= PLANTS[id].mix[k]);
                    return (
                      <button
                        key={id}
                        onClick={() => applyGardenPreset(id)}
                        disabled={!canAfford}
                        className="btn-tactile px-3 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
                      >
                        {PLANTS[id].n} ({MATERIAL_KEYS.map((k) => `${MATERIALS[k].short}${PLANTS[id].mix[k]}`).join('-')})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {MATERIAL_KEYS.map((key) => {
                const info = MATERIALS[key];
                const left = state.m[key] - mix[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <ResourceIcon type={key} className="w-6 h-6 shrink-0" />
                      <div>
                        <div className="font-semibold text-sm text-[var(--ink)]">
                          {info.name} · {info.nutrient}
                        </div>
                        <div className="text-xs text-[var(--mut)] tabular-nums">Còn lại trong kho: {left}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => adjust(key, -1)}
                        disabled={mix[key] <= 0}
                        className="btn-tactile w-8 h-8 rounded-lg bg-[var(--paper)] border border-[var(--line)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        aria-label={`Giảm ${info.name}`}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-5 text-center font-bold text-base tabular-nums">{mix[key]}</span>
                      <button
                        onClick={() => adjust(key, 1)}
                        disabled={total >= 4 || mix[key] >= state.m[key]}
                        className="btn-tactile w-8 h-8 rounded-lg bg-[var(--green)] text-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
                        aria-label={`Tăng ${info.name}`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Matching Plants Preview */}
            <div className="rounded-xl border border-[var(--line)] p-3.5 bg-[var(--paper)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--ink)]">
                Tỉ lệ đang chọn: <span className="tabular-nums">{total}/4 phần</span>
              </div>
              {total === 4 ? (
                matchingIds.length > 0 ? (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">
                    Phù hợp hoàn hảo cho:{' '}
                    <strong>
                      {matchingIds.slice(0, 8).map((id) => PLANTS[id].n).join(', ')}
                      {matchingIds.length > 8 ? ` và ${matchingIds.length - 8} loài khác` : ''}
                    </strong>
                    .
                  </p>
                ) : (
                  <p className="text-xs text-[var(--mut)]">
                    Chưa khớp đúng công thức chuẩn nào — vẫn bón được nhưng hiệu quả tăng trưởng thấp hơn.
                  </p>
                )
              ) : (
                <p className="text-xs text-[var(--mut)]">Chọn đủ 4 phần để xem danh sách cây hợp công thức.</p>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={total !== 4}
              className="btn-tactile w-full py-3 rounded-xl bg-[var(--green)] text-white text-sm font-bold shadow-[0_4px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer"
            >
              Đem ủ mẻ phân ({total}/4)
            </button>
          </section>

          {/* Fermenting Storage */}
          <section className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">Kho phân đang ủ</h3>
              <span className="text-xs text-[var(--mut)] tabular-nums">{state.bags.length} mẻ</span>
            </div>

            {state.universal > 0 && (
              <div className="rounded-xl bg-amber-500/12 border border-amber-500/30 p-3 text-xs text-[var(--ink)] flex items-center justify-between">
                <span>
                  <strong>Phân vạn năng</strong> (hợp mọi loài cây)
                </span>
                <span className="font-bold tabular-nums">{state.universal} túi</span>
              </div>
            )}

            {state.bags.length === 0 ? (
              <p className="text-sm text-[var(--mut)] py-6 text-center">
                Chưa có mẻ phân nào. Hãy trộn 4 phần bên cạnh để bắt đầu ủ.
              </p>
            ) : (
              <div className="space-y-2.5">
                {state.bags.map((bag) => {
                  const isReady = bag.ready <= state.t;
                  const hoursLeft = Math.max(0, Math.ceil(bag.ready - state.t));
                  const matches = findMatchingPlants(bag.r);
                  return (
                    <div
                      key={bag.id}
                      className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[var(--ink)]">
                          {bag.label || formatRecipe(bag.r)}
                        </span>
                        <span
                          className={`text-xs font-semibold tabular-nums inline-flex items-center gap-1 ${
                            isReady
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {isReady ? <Check className="w-3.5 h-3.5" /> : null}
                          {isReady ? 'Dùng được' : `Còn ${hoursLeft} giờ`}
                        </span>
                      </div>

                      {matches.length > 0 && (
                        <p className="text-[11px] text-[var(--mut)] truncate">
                          Hợp: {matches.slice(0, 4).map((id) => PLANTS[id].n).join(', ')}
                          {matches.length > 4 ? ` +${matches.length - 4}` : ''}
                        </p>
                      )}

                      <div className="flex items-center gap-2">
                        {!isReady && (
                          <button
                            onClick={() => onSpeedUpBag(bag.id)}
                            disabled={state.coin < 10}
                            className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            <Zap className="w-3 h-3" />
                            Ủ nhanh (10 xu)
                          </button>
                        )}
                        <button
                          onClick={() => onDiscardBag(bag.id)}
                          className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--paper)] border border-[var(--line)] text-xs text-[var(--mut)] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Bỏ
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
