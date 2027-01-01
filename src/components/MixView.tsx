import React, { useState } from 'react';
import { Check, Minus, Plus, Trash2, Zap } from 'lucide-react';
import { MATERIALS, MATERIAL_KEYS, PLANTS } from '../game/data';
import { findMatchingPlants, formatRecipe } from '../game/engine';
import type { GameState, MaterialKey } from '../game/types';
import { ResourceIcon } from './Icons';

interface MixViewProps {
  state: GameState;
  onCompost: (recipe: Record<MaterialKey, number>) => void;
  onSpeedUpBag: (bagId: string) => void;
  onDiscardBag: (bagId: string) => void;
}

export const MixView: React.FC<MixViewProps> = ({
  state,
  onCompost,
  onSpeedUpBag,
  onDiscardBag,
}) => {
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[var(--ink)]">Trộn &amp; ủ phân hữu cơ</h2>
        <p className="text-sm text-[var(--mut)]">
          Phối đúng 4 phần nguyên liệu để tạo công thức NPK, ủ 24 giờ (hoặc ủ nhanh bằng 10 xu).
        </p>
      </div>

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
                        {formatRecipe(bag.r)}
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
    </div>
  );
};
