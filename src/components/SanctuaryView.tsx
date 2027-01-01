import React, { useState } from 'react';
import { Check, Leaf, Mountain, ShieldCheck } from 'lucide-react';
import {
  MAX_LEGACY_SLOTS,
  MUTATIONS,
  PLANTS,
  RESOURCE_NAMES,
  RESTORATION_ZONES,
  TIERS,
  TRAITS,
} from '../game/data';
import { getLegacyBuffTotals, getTraitLevels } from '../game/engine';
import type { GameState, LegacyPlantEntry, ResourceKey, RestorationZoneDef, ViewKey } from '../game/types';
import { ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface SanctuaryViewProps {
  state: GameState;
  onArchiveLegacy: (specimenId: string) => void;
  onCompleteRestoration: (zone: RestorationZoneDef, matchLabel: string) => void;
  onNavigate: (view: ViewKey) => void;
}

const BUFF_LABELS: Record<LegacyPlantEntry['buffKind'], string> = {
  growth: 'Tốc độ lớn',
  mutation: 'Tỷ lệ đột biến',
  moist: 'Giữ ẩm đất',
  sell: 'Giá bán nông sản',
  resist: 'Kháng sâu bệnh',
};

export const SanctuaryView: React.FC<SanctuaryViewProps> = ({
  state,
  onArchiveLegacy,
  onCompleteRestoration,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'legacy' | 'restore'>('legacy');
  const legacyBuffs = getLegacyBuffTotals(state);
  const legacyList = state.legacyPlants || [];
  const legacyFull = legacyList.length >= MAX_LEGACY_SLOTS;

  // Specimens eligible for Legacy Sanctuary: mutated OR generation >= 2 OR trait sum >= 8
  const eligibleLegacy = (state.specimens || []).filter((s) => {
    if (!PLANTS[s.speciesId] || s.isLegacy || s.listed || s.inAuction) return false;
    const sum = s.traits.reduce((a, b) => a + b, 0);
    return s.mutation !== 'none' || s.generation >= 2 || sum >= 8;
  });

  const findZoneMatch = (zone: RestorationZoneDef): string | null => {
    if (zone.requiredMutation) {
      const sp = (state.specimens || []).find(
        (s) => s.mutation === zone.requiredMutation && !s.listed && !s.inAuction
      );
      return sp ? sp.nickname : null;
    }
    if (zone.minTraitIdx !== undefined && zone.minTraitLevel !== undefined) {
      const sp = (state.specimens || []).find(
        (s) => (s.traits[zone.minTraitIdx!] || 0) >= zone.minTraitLevel!
      );
      if (sp) return sp.nickname;
      const speciesId = Object.keys(state.lv).find(
        (id) => getTraitLevels(state, id)[zone.minTraitIdx!] >= zone.minTraitLevel!
      );
      if (speciesId) return PLANTS[speciesId].n;
    }
    return null;
  };

  const doneCount = (state.restorationDone || []).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[var(--ink)]">Bảo tồn &amp; Phục hồi</h2>
        <p className="text-sm text-[var(--mut)]">
          Lưu giữ những cá thể đỉnh cao làm Cây Di Sản để tăng sức mạnh toàn vườn, và lai tạo giống đặc thù giải cứu 5 vùng đất hoang hóa.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        <button
          onClick={() => setTab('legacy')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
            tab === 'legacy' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Cây Di Sản ({legacyList.length}/{MAX_LEGACY_SLOTS})
        </button>
        <button
          onClick={() => setTab('restore')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
            tab === 'restore' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <Mountain className="w-4 h-4" />
          Phục hồi hệ sinh thái ({doneCount}/{RESTORATION_ZONES.length})
        </button>
      </div>

      {/* TAB 1: LEGACY PLANTS */}
      {tab === 'legacy' && (
        <div className="space-y-5">
          {/* Active Global Buff Summary */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 sm:p-5">
            <h3 className="font-display font-bold text-base text-[var(--ink)] mb-3">
              Hiệu ứng hỗ trợ toàn khu vườn từ Cây Di Sản
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
              {(['growth', 'mutation', 'moist', 'resist', 'sell'] as const).map((k) => (
                <div key={k} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3">
                  <div className="text-xl font-extrabold font-display text-emerald-700 dark:text-emerald-400">
                    +{legacyBuffs[k]}%
                  </div>
                  <div className="text-xs text-[var(--mut)]">{BUFF_LABELS[k]}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Sanctuary Pedestals */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: MAX_LEGACY_SLOTS }).map((_, idx) => {
              const entry = legacyList[idx];
              if (!entry) {
                return (
                  <div
                    key={`empty-slot-${idx}`}
                    className="rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--paper)]/60 p-6 flex flex-col items-center justify-center text-center gap-1.5 min-h-[210px]"
                  >
                    <Leaf className="w-6 h-6 text-[var(--mut)] opacity-60" />
                    <div className="font-display font-bold text-sm text-[var(--mut)]">
                      Bệ bảo tồn #{idx + 1} trống
                    </div>
                    <div className="text-xs text-[var(--mut)]">
                      Đưa cá thể F2+, đột biến hoặc tổng gen ≥ 8 vào đây
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={entry.id}
                  className="rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-4 flex flex-col gap-2.5"
                >
                  <div className="h-28 rounded-xl bg-[var(--paper-alt)] p-2">
                    <PlantArt
                      id={entry.speciesId}
                      mutation={entry.mutation}
                      leafHue={entry.leafHue}
                      sway
                      className="w-full h-full"
                    />
                  </div>
                  <div>
                    <div className="font-display font-bold text-base text-[var(--ink)]">{entry.name}</div>
                    <div className="text-xs text-[var(--mut)] tabular-nums">
                      {MUTATIONS[entry.mutation].name} · F{entry.generation} · Lai bởi {entry.breederName}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums pt-1 border-t border-[var(--line)]">
                    Buff vĩnh viễn: {BUFF_LABELS[entry.buffKind]} +{entry.buffValue}%
                  </div>
                </div>
              );
            })}
          </section>

          {/* Eligible Candidates */}
          <section className="space-y-3">
            <h3 className="font-display font-bold text-lg text-[var(--ink)]">
              Cá thể đủ điều kiện phong Di Sản ({eligibleLegacy.length})
            </h3>
            {eligibleLegacy.length === 0 ? (
              <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-6 text-xs text-[var(--mut)] flex flex-wrap items-center justify-between gap-3">
                <span>
                  Cần ít nhất 1 cá thể có biến thể đột biến, đạt thế hệ F2+, hoặc tổng 8 gen từ cấp 8 trở lên.
                </span>
                <button
                  onClick={() => onNavigate('gene')}
                  className="text-purple-700 dark:text-purple-300 font-bold hover:underline cursor-pointer"
                >
                  Qua Phòng di truyền →
                </button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {eligibleLegacy.map((spec) => (
                  <div
                    key={spec.id}
                    className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 shrink-0">
                        <PlantArt
                          id={spec.speciesId}
                          mutation={spec.mutation}
                          leafHue={spec.leafHue}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                          {spec.nickname}
                        </div>
                        <div className="text-xs text-[var(--mut)] tabular-nums truncate">
                          {MUTATIONS[spec.mutation].name} · {TIERS[PLANTS[spec.speciesId].tier].name} · Thuần {spec.purity}%
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => onArchiveLegacy(spec.id)}
                      disabled={legacyFull}
                      className="btn-tactile px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_2px_0_#b45309] disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      Đưa vào
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ECOSYSTEM RESTORATION */}
      {tab === 'restore' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 text-xs text-[var(--mut)] flex flex-wrap items-center justify-between gap-2">
            <span>
              Mỗi vùng đất được phục hồi sẽ chuyển sang màu xanh tươi và tặng thưởng vật phẩm đột biến hiếm cùng vé quay.
            </span>
            <span className="font-bold text-[var(--ink)] tabular-nums">
              Đã giải cứu: {doneCount}/{RESTORATION_ZONES.length} vùng đất
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {RESTORATION_ZONES.map((zone) => {
              const done = (state.restorationDone || []).includes(zone.id);
              const matchName = !done ? findZoneMatch(zone) : null;
              const gradFrom = done ? zone.doneFrom : zone.colorFrom;
              const gradTo = done ? zone.doneTo : zone.colorTo;

              return (
                <article
                  key={zone.id}
                  className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] shadow-[0_3px_0_var(--line)] overflow-hidden flex flex-col justify-between"
                >
                  <div
                    className="h-24 p-4 flex items-end justify-between"
                    style={{ background: `linear-gradient(135deg, ${gradFrom}, ${gradTo})` }}
                  >
                    <div className="text-white drop-shadow-sm">
                      <div className="text-[11px] font-semibold opacity-95">
                        {zone.botanist} · {done ? 'Đã xanh tươi trở lại' : 'Đang hoang hóa'}
                      </div>
                      <h3 className="font-display font-extrabold text-xl leading-tight">{zone.title}</h3>
                    </div>
                    {done && (
                      <span className="w-8 h-8 rounded-full bg-white/90 text-emerald-700 flex items-center justify-center shrink-0">
                        <Check className="w-5 h-5" />
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-xs text-[var(--mut)] leading-relaxed">{zone.story}</p>
                      <div className="text-xs font-semibold text-[var(--ink)]">
                        Yêu cầu: <span className="text-purple-700 dark:text-purple-300">{zone.requirementLabel}</span>
                      </div>
                      {zone.minTraitIdx !== undefined && (
                        <div className="text-[11px] text-[var(--mut)]">
                          Mẹo: Nâng cấp gen <strong>{TRAITS[zone.minTraitIdx].name}</strong> trong Sổ cây hoặc cấy ghép đoạn gen này.
                        </div>
                      )}
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-[var(--ink)] pt-1 tabular-nums">
                        {Object.entries(zone.reward).map(([k, val]) => (
                          <span key={k} className="inline-flex items-center gap-1">
                            <ResourceIcon type={k as ResourceKey} className="w-3.5 h-3.5" />
                            {val} {RESOURCE_NAMES[k as ResourceKey]}
                          </span>
                        ))}
                      </div>
                    </div>

                    {done ? (
                      <div className="py-2 rounded-xl bg-emerald-500/12 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Hoàn thành phục hồi
                      </div>
                    ) : (
                      <button
                        onClick={() => matchName && onCompleteRestoration(zone, matchName)}
                        disabled={!matchName}
                        className="btn-tactile w-full py-2.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer"
                      >
                        {matchName ? `Phục hồi bằng ${matchName}` : 'Chưa có giống cây đạt chuẩn'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
