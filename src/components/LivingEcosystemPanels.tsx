import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bird,
  Bug,
  ChevronDown,
  ChevronUp,
  Flower2,
  Home,
  MoonStar,
  ShieldCheck,
  Sparkles,
  Sun,
  Trees,
  Waves,
  Worm,
  X,
} from 'lucide-react';
import { HELPERS, PLANTS, THREATS } from '../game/data';
import { getEnvironmentState } from '../game/ecosystem';
import {
  FLOWERING_STAGE_LABELS,
  HABITAT_DEFS,
  HABITAT_KEYS,
  HELPER_ECO_PROFILES,
  computeHelperActivity,
  ensureLivingEcosystemState,
  getHabitatEffectiveCoverage,
  getHabitatUpgradeCost,
  getLivingSummary,
} from '../game/livingEcosystem';
import type { CoverageGroup, GameState, HabitatKey, HelperKey } from '../game/types';

function coverageLabel(c: CoverageGroup): string {
  if (c === 'zone_a') return 'Khu A (ô 1–6)';
  if (c === 'zone_b') return 'Khu B (ô 7–12)';
  return 'Toàn khu vườn';
}

function pressureColor(val: number): string {
  if (val >= 65) return 'text-rose-700 dark:text-rose-400';
  if (val >= 40) return 'text-amber-700 dark:text-amber-400';
  return 'text-emerald-700 dark:text-emerald-400';
}

function pressureBarCls(val: number): string {
  if (val >= 65) return 'bg-rose-500';
  if (val >= 40) return 'bg-amber-500';
  return 'bg-emerald-500';
}

const HABITAT_ICONS: Record<HabitatKey, React.ReactNode> = {
  pollinator_garden: <Flower2 className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />,
  soil_habitat: <Worm className="w-4 h-4 text-amber-700 dark:text-amber-400" />,
  pond_wetland: <Waves className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
  wildlife_shelter: <Home className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />,
};

const HELPER_MINI_ICON: Record<HelperKey, React.ReactNode> = {
  giun_dat: <Worm className="w-4 h-4 text-amber-700 dark:text-amber-400" />,
  chim_se: <Bird className="w-4 h-4 text-sky-700 dark:text-sky-400" />,
  bo_rua: <Bug className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
  ong_mat: <ShieldCheck className="w-4 h-4 text-amber-500" />,
  buom_phan: <Sparkles className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />,
  ech_xanh: <Waves className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
  cu_meo: <MoonStar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
};

interface EcosystemOverviewPanelProps {
  state: GameState;
  reducedEffects: boolean;
  onToggleReducedEffects: () => void;
}

export const EcosystemOverviewPanel: React.FC<EcosystemOverviewPanelProps> = ({
  state,
  reducedEffects,
  onToggleReducedEffects,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const { living, bio, env, totalHelpers, activeHabitats } = useMemo(
    () => getLivingSummary(state),
    [state]
  );

  const bdRows = [
    { label: 'Đa dạng thực vật', value: bio.breakdown.plantDiversity },
    { label: 'Đa dạng sinh vật', value: bio.breakdown.helperDiversity },
    { label: 'Đa dạng sinh cảnh', value: bio.breakdown.habitatDiversity },
    { label: 'Hoạt động thụ phấn', value: bio.breakdown.pollinationActivity },
    { label: 'Cân bằng sinh thái', value: bio.breakdown.ecologicalBalance },
    { label: 'Sức khỏe đất sống', value: bio.breakdown.soilEcosystemHealth },
  ];

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Trees className="w-4 h-4 text-[var(--green)]" />
            <h3 className="font-display font-bold text-base text-[var(--ink)]">
              Hệ sinh thái sống
            </h3>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {bio.score}/100 · {bio.label}
            </span>
          </div>
          <p className="text-xs text-[var(--mut)]">
            Danh hiệu: <strong className="text-[var(--ink)]">{bio.titleUnlocked}</strong> ·{' '}
            {env.isNight ? 'Nhịp sinh thái ban đêm (Cú mèo tuần tra)' : 'Nhịp sinh thái ban ngày (Ong, bướm & chim sẻ)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--mut)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={reducedEffects}
              onChange={onToggleReducedEffects}
              className="accent-[var(--green)]"
            />
            Giảm hiệu ứng sinh vật
          </label>
          <button
            onClick={() => setShowDetails((v) => !v)}
            className="btn-tactile inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
          >
            <span>Chi tiết &amp; sự kiện</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2.5 border-t border-[var(--line)] text-xs tabular-nums">
        <div>
          <div className="font-bold text-[var(--ink)]">{bio.score}/100</div>
          <div className="text-[11px] text-[var(--mut)]">Đa dạng sinh học</div>
        </div>
        <div>
          <div className="font-bold text-emerald-700 dark:text-emerald-400">{Math.round(living.ecosystemHealth)}%</div>
          <div className="text-[11px] text-[var(--mut)]">Sức khỏe hệ</div>
        </div>
        <div>
          <div className="font-bold text-[var(--ink)]">{totalHelpers} cá thể</div>
          <div className="text-[11px] text-[var(--mut)]">{activeHabitats}/{HABITAT_KEYS.length} sinh cảnh</div>
        </div>
        <div>
          <div className="font-bold text-fuchsia-700 dark:text-fuchsia-400">{Math.round(living.pollinationIndex)}/100</div>
          <div className="text-[11px] text-[var(--mut)]">Thụ phấn TB</div>
        </div>
        <div>
          <div className={`font-bold ${pressureColor(living.pestPressure)}`}>{Math.round(living.pestPressure)}/100</div>
          <div className="text-[11px] text-[var(--mut)]">Áp lực sâu hại</div>
        </div>
        <div>
          <div className={`font-bold ${pressureColor(living.diseasePressure)}`}>{Math.round(living.diseasePressure)}/100</div>
          <div className="text-[11px] text-[var(--mut)]">Áp lực dịch bệnh</div>
        </div>
      </div>

      {living.activeEvents.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--line)]">
          {living.activeEvents.map((ev) => {
            const remH = Math.max(0, Math.ceil(ev.startTime + ev.duration - state.t));
            const isWarn = ev.eventType === 'pest_outbreak';
            return (
              <div
                key={ev.eventId}
                className={`flex-1 min-w-[210px] rounded-xl px-3 py-2 border text-xs space-y-0.5 ${
                  isWarn
                    ? 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
                    : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1">
                    {isWarn ? <AlertTriangle className="w-3.5 h-3.5" /> : <Activity className="w-3.5 h-3.5" />}
                    {ev.name}
                  </span>
                  <span className="tabular-nums text-[11px] opacity-80">còn {remH}g</span>
                </div>
                <p className="text-[11px] opacity-90">{ev.desc}</p>
                {ev.rewardSummary && <div className="text-[11px] font-semibold">{ev.rewardSummary}</div>}
              </div>
            );
          })}
        </div>
      )}

      {showDetails && (
        <div className="grid gap-4 md:grid-cols-2 pt-3 border-t border-[var(--line)] text-xs">
          <div className="space-y-2">
            <div className="font-semibold text-[var(--mut)]">Thành phần Đa dạng sinh học:</div>
            {bdRows.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ink)] font-medium">{row.label}</span>
                  <span className="text-[var(--mut)] font-bold">{row.value}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--line)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--green)] transition-all duration-300"
                    style={{ width: `${row.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-[var(--mut)]">Lịch sử sự kiện sinh thái gần đây:</div>
            {living.eventHistory.length === 0 ? (
              <p className="text-[var(--mut)]">
                Chưa có sự kiện nào kết thúc. Hãy duy trì đa dạng cây và xây thêm sinh cảnh để kích hoạt sự kiện.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {living.eventHistory.slice(0, 6).map((ev) => (
                  <div key={ev.eventId} className="rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] px-2.5 py-1.5">
                    <div className="font-bold text-[var(--ink)]">{ev.name}</div>
                    <div className="text-[11px] text-[var(--mut)]">{ev.desc}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

interface HabitatManagerPanelProps {
  state: GameState;
  onUpgradeHabitat: (habitatKey: HabitatKey) => void;
}

export const HabitatManagerPanel: React.FC<HabitatManagerPanelProps> = ({
  state,
  onUpgradeHabitat,
}) => {
  const living = useMemo(() => ensureLivingEcosystemState(state), [state]);

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3.5">
      <div>
        <h3 className="font-display font-bold text-lg text-[var(--ink)]">
          Quản lý sinh cảnh (Habitats)
        </h3>
        <p className="text-xs text-[var(--mut)]">
          Xây dựng môi trường sống để thu hút và nâng cao hiệu quả của từng nhóm sinh vật. Nâng cấp từ cấp 3 mở rộng phạm vi toàn vườn.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {HABITAT_KEYS.map((hk) => {
          const def = HABITAT_DEFS[hk];
          const hs = living.habitats[hk];
          const level = hs?.level || 0;
          const maxed = level >= def.maxLevel;
          const cost = getHabitatUpgradeCost(hk, level);
          const cov = level > 0 ? getHabitatEffectiveCoverage(hs) : def.baseCoverageGroup;
          const speciesNames = def.supportedSpecies.map((s) => HELPERS[s].name).join(', ');

          return (
            <div
              key={hk}
              className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-[var(--ink)]">
                    {HABITAT_ICONS[hk]}
                    <span>{def.name}</span>
                  </div>
                  <span className="text-xs font-bold text-[var(--mut)] tabular-nums">
                    Cấp {level}/{def.maxLevel}
                  </span>
                </div>
                <p className="text-xs text-[var(--mut)] leading-relaxed">{def.desc}</p>
                <div className="space-y-0.5 text-[11px] tabular-nums">
                  <div className="text-[var(--ink)]">
                    Hỗ trợ: <strong>{speciesNames}</strong>
                  </div>
                  <div className="text-[var(--mut)]">
                    Phạm vi: {coverageLabel(cov)}
                    {level > 0 ? ` · Thu hút ${hs.attractionRating}%` : ''}
                  </div>
                </div>
                {level > 0 && (
                  <div className="space-y-0.5 pt-0.5">
                    <div className="flex justify-between text-[11px] text-[var(--mut)] tabular-nums">
                      <span>Tình trạng sinh cảnh</span>
                      <span>{Math.round(hs.condition)}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--line)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, hs.condition))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={() => onUpgradeHabitat(hk)}
                disabled={maxed || state.coin < cost}
                className="btn-tactile w-full py-1.5 rounded-xl bg-[var(--wood)] text-white text-xs font-bold shadow-[0_2px_0_var(--wood-dark)] disabled:opacity-45 cursor-pointer"
              >
                {maxed
                  ? 'Đã đạt cấp tối đa'
                  : level === 0
                    ? `Xây dựng (${cost} xu)`
                    : `Nâng cấp C${level + 1} (${cost} xu)`}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface WildlifeInspectorCardProps {
  state: GameState;
  helperKey: HelperKey;
  onClose: () => void;
}

export const WildlifeInspectorCard: React.FC<WildlifeInspectorCardProps> = ({
  state,
  helperKey,
  onClose,
}) => {
  const hDef = HELPERS[helperKey];
  const profile = HELPER_ECO_PROFILES[helperKey];
  const env = useMemo(() => getEnvironmentState(state.t), [state.t]);
  const living = useMemo(() => ensureLivingEcosystemState(state), [state]);
  const soilKeys = Object.keys(state.eco?.plotSoils || {});
  const avgOM =
    soilKeys.length > 0
      ? soilKeys.reduce((acc, k) => acc + (state.eco?.plotSoils[k]?.organicMatter ?? 55), 0) / soilKeys.length
      : 55;
  const activity = computeHelperActivity(helperKey, env, living.habitats, avgOM);
  const owned = state.helpers?.[helperKey] || 0;
  const hab = living.habitats[profile.preferredHabitat];
  const habDef = HABITAT_DEFS[profile.preferredHabitat];

  const targets: string[] = [];
  if (profile.interactionTargets.plants === 'flowering') targets.push('Cây đang ra hoa / đậu quả');
  if (profile.interactionTargets.pests?.length) {
    targets.push(profile.interactionTargets.pests.map((tid) => THREATS[tid].name).join(', '));
  }
  if (profile.interactionTargets.soil) targets.push('Cấu trúc & độ thoáng đất P1');
  if (profile.interactionTargets.monitoring) targets.push('Giám sát sinh thái toàn vườn');

  const statusText =
    activity.status === 'active'
      ? 'Đang hoạt động'
      : activity.status === 'reduced'
        ? 'Giảm hiệu quả'
        : 'Đang nghỉ';
  const statusCls =
    activity.status === 'active'
      ? 'text-emerald-700 dark:text-emerald-400'
      : activity.status === 'reduced'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-[var(--mut)]';

  return (
    <div className="rounded-xl bg-[var(--paper)] border-2 border-[var(--green)]/50 p-4 space-y-2.5 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {HELPER_MINI_ICON[helperKey]}
          <div>
            <div className="font-display font-bold text-sm text-[var(--ink)]">
              Hồ sơ sinh thái: {hDef.name} ({owned}/{profile.populationLimit})
            </div>
            <div className="text-[11px] text-[var(--mut)]">{profile.roleLabel}</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-[var(--paper-alt)] text-[var(--mut)] cursor-pointer"
          aria-label="Đóng hồ sơ"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-2 tabular-nums">
        <div>
          <span className="text-[var(--mut)]">Sinh cảnh ưa thích:</span>{' '}
          <strong className="text-[var(--ink)]">
            {habDef.name} (cấp {hab?.level || 0})
          </strong>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[var(--mut)]">Chu kỳ hoạt động:</span>
          {profile.activityPeriod === 'day' ? (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
              <Sun className="w-3.5 h-3.5" /> Ban ngày
            </span>
          ) : profile.activityPeriod === 'night' ? (
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-400">
              <MoonStar className="w-3.5 h-3.5" /> Ban đêm
            </span>
          ) : (
            <span className="font-semibold text-[var(--ink)]">Cả ngày &amp; đêm</span>
          )}
        </div>
        <div>
          <span className="text-[var(--mut)]">Trạng thái:</span>{' '}
          <strong className={statusCls}>{statusText} ({Math.round(activity.factor * 100)}%)</strong>
        </div>
        <div>
          <span className="text-[var(--mut)]">Phạm vi:</span>{' '}
          <strong className="text-[var(--ink)]">
            {coverageLabel(hab && hab.level > 0 ? getHabitatEffectiveCoverage(hab) : profile.coverageGroup)}
          </strong>
        </div>
      </div>

      <div className="space-y-0.5 text-[11px] text-[var(--ink)] pt-1.5 border-t border-[var(--line)]">
        <div><span className="text-[var(--mut)]">Mục tiêu tương tác:</span> {targets.join(' · ')}</div>
        <div><span className="text-[var(--mut)]">Môi trường hiện tại:</span> {activity.reason}</div>
        <div><span className="text-[var(--mut)]">Đóng góp:</span> {profile.ecologicalContribution}</div>
      </div>
    </div>
  );
};

interface PlotEcologyStripProps {
  state: GameState;
  plotIndex: number;
}

export const PlotEcologyStrip: React.FC<PlotEcologyStripProps> = ({ state, plotIndex }) => {
  const plot = state.plots[plotIndex];
  const living = useMemo(() => ensureLivingEcosystemState(state), [state]);
  if (!plot || !PLANTS[plot.id]) return null;
  const pEco = living.plots[String(plotIndex)];
  if (!pEco) return null;

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] space-y-2.5 text-xs tabular-nums">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="font-display font-bold text-base text-[var(--ink)]">
          Cân bằng sinh học · Ô #{plotIndex + 1}
        </div>
        <div className="font-semibold text-emerald-700 dark:text-emerald-400">
          Sức khỏe sinh thái {Math.round(pEco.ecologicalHealth)}/100
        </div>
      </div>

      <div className="text-[var(--mut)]">
        Giai đoạn sinh học: <strong className="text-[var(--ink)]">{FLOWERING_STAGE_LABELS[pEco.pollination.floweringStage]}</strong>
        {pEco.pollination.needsPollination ? (
          <> · Thưởng đậu quả dự kiến <strong className="text-fuchsia-700 dark:text-fuchsia-400">+{pEco.pollination.yieldBonusPct}%</strong></>
        ) : (
          <> · Loài không phụ thuộc côn trùng thụ phấn</>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--ink)] font-medium">Chỉ số thụ phấn</span>
            <span className="font-bold text-fuchsia-700 dark:text-fuchsia-400">
              {pEco.pollination.needsPollination ? `${Math.round(pEco.pollination.pollinationIndex)}/100` : 'Không cần'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
            <div
              className="h-full rounded-full bg-fuchsia-500 transition-all duration-300"
              style={{ width: `${pEco.pollination.needsPollination ? pEco.pollination.pollinationIndex : 0}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--ink)] font-medium">Áp lực sâu hại (Pest)</span>
            <span className={`font-bold ${pressureColor(pEco.pestPressure)}`}>
              {Math.round(pEco.pestPressure)}/100
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${pressureBarCls(pEco.pestPressure)}`}
              style={{ width: `${pEco.pestPressure}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--ink)] font-medium">Áp lực dịch bệnh</span>
            <span className={`font-bold ${pressureColor(pEco.diseasePressure)}`}>
              {Math.round(pEco.diseasePressure)}/100
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${pressureBarCls(pEco.diseasePressure)}`}
              style={{ width: `${pEco.diseasePressure}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
