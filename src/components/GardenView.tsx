import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bird,
  BookOpen,
  Bug,
  Droplets,
  Heart,
  MoonStar,
  Pause,
  Play,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  Waves,
  Worm,
} from 'lucide-react';
import {
  FERTILIZER_KEYS,
  FERTILIZERS,
  HELPERS,
  HELPER_KEYS,
  MATERIALS,
  MATERIAL_KEYS,
  MAX_PLOTS,
  MUTATIONS,
  PLANTS,
  PLOT_UNLOCK_COSTS,
  THREATS,
  TIERS,
  TRAITS,
  WEATHER_INFO,
} from '../game/data';
import {
  formatRecipe,
  getEvolutionStars,
  getGrowthSpeed,
  getHelperGrowthMult,
  getHelperMoistSaveMult,
  getLegacyBuffTotals,
  getMutationEnvironment,
  getPollinatorBonus,
  getSkyMode,
  getSpecialTraitForPlant,
  getTraitLevels,
  getWeatherAt,
  getWeatherCompatibility,
} from '../game/engine';
import {
  SOIL_TYPES,
  evaluatePlotCompatibility,
  getEnvironmentState,
  getPlotSoil,
} from '../game/ecosystem';
import {
  HELPER_ECO_PROFILES,
  computeHelperActivity,
  ensureLivingEcosystemState,
  getThreatCounterDescription,
} from '../game/livingEcosystem';
import {
  REGION_DEFS,
  ensureWorldState,
  getRegionExpandPlotCost,
  getRegionalEnvironmentState,
} from '../game/world';
import type { AfkState, FertilizerKey, GameState, HabitatKey, HelperKey, PlantSpecimen, RegionKey, SoilTypeKey, ViewKey } from '../game/types';
import { PlantCompatibilityPanel, SeasonDashboard, SoilInspectorPanel } from './EcosystemPanels';
import {
  EcosystemOverviewPanel,
  HabitatManagerPanel,
  PlotEcologyStrip,
  WildlifeInspectorCard,
} from './LivingEcosystemPanels';
import { WorldMapPanel } from './WorldMapPanel';
import { BoostIcon, CoinIcon, DropIcon, ResourceIcon, StarBadgeIcon, UniversalBagIcon } from './Icons';
import { PlantArt, SceneFrame } from './SceneFrame';

const HELPER_ICONS: Record<HelperKey, React.ReactNode> = {
  giun_dat: <Worm className="w-5 h-5 text-amber-700 dark:text-amber-400" />,
  chim_se: <Bird className="w-5 h-5 text-sky-700 dark:text-sky-400" />,
  bo_rua: <Bug className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
  ong_mat: <ShieldCheck className="w-5 h-5 text-amber-500" />,
  buom_phan: <Sparkles className="w-5 h-5 text-fuchsia-600 dark:text-fuchsia-400" />,
  ech_xanh: <Waves className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
  cu_meo: <MoonStar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
};

interface GardenViewProps {
  state: GameState;
  onSelectPlot: (idx: number) => void;
  onPickSeed: (idx: number) => void;
  onWaterAll: () => void;
  onHarvestAll: () => void;
  onCureAllThreats: () => void;
  onQuickSowCompatible: () => void;
  onUnlockPlot: () => void;
  onUpdateAfk: (patch: Partial<AfkState>) => void;
  onCureThreat: (plotIdx: number) => void;
  onAdoptHelper: (helperKey: HelperKey) => void;
  onUpgradeHabitat: (habitatKey: HabitatKey) => void;
  onSelectRegion: (regionId: RegionKey) => void;
  onUnlockRegion: (regionId: RegionKey) => void;
  onClaimRegionMission: (regionId: RegionKey, missionId: string) => void;
  onNavigate: (view: ViewKey) => void;
}

export const GardenView: React.FC<GardenViewProps> = ({
  state,
  onSelectPlot,
  onPickSeed,
  onWaterAll,
  onHarvestAll,
  onCureAllThreats,
  onQuickSowCompatible,
  onUnlockPlot,
  onUpdateAfk,
  onCureThreat,
  onAdoptHelper,
  onUpgradeHabitat,
  onSelectRegion,
  onUnlockRegion,
  onClaimRegionMission,
  onNavigate,
}) => {
  const [subView, setSubView] = useState<'garden' | 'map' | 'journal'>('garden');
  const [selectedHelper, setSelectedHelper] = useState<HelperKey | null>(null);
  const [reducedEffects, setReducedEffects] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vuonmam_reduced_eco_fx') === '1';
    } catch {
      return false;
    }
  });
  const toggleReducedEffects = () => {
    setReducedEffects((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('vuonmam_reduced_eco_fx', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const sky = getSkyMode(state.t);
  const weather = getWeatherAt(state.t);
  const wInfo = WEATHER_INFO[weather];
  const env = getMutationEnvironment(state.t);
  const world = ensureWorldState(state);
  const activeRegionId = world.activeRegionId;
  const activeRegionDef = REGION_DEFS[activeRegionId];
  const ecoEnv = getRegionalEnvironmentState(activeRegionId, state.t);
  const living = ensureLivingEcosystemState(state);
  const legacyBuffs = getLegacyBuffTotals(state);
  const pollinator = getPollinatorBonus(state);
  const nextUnlockCost = activeRegionDef.isHomeRegion
    ? PLOT_UNLOCK_COSTS[state.plots.length] || 0
    : getRegionExpandPlotCost(activeRegionId, state.plots.length);
  const ripeCount = state.plots.filter((p) => p && p.health > 0 && p.growth >= PLANTS[p.id].days).length;
  const emptyCount = state.plots.filter((p) => p === null).length;
  const threatCount = state.plots.filter((p) => p && p.health > 0 && p.threat).length;
  const thirstyCount = state.plots.filter(
    (p) => p && p.health > 0 && p.growth < PLANTS[p.id].days && p.moist < 80
  ).length;
  const compatIdealCount = state.plots.filter(
    (p) => p && p.health > 0 && getWeatherCompatibility(p.id, weather).level === 'ideal'
  ).length;
  const compatGoodCount = state.plots.filter(
    (p) => p && p.health > 0 && getWeatherCompatibility(p.id, weather).level === 'good'
  ).length;
  const compatHarshCount = state.plots.filter(
    (p) => p && p.health > 0 && getWeatherCompatibility(p.id, weather).level === 'harsh'
  ).length;

  return (
    <div className="space-y-5">
      {/* Region & World Sub-view Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        <button
          onClick={() => setSubView('garden')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            subView === 'garden' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          Khu vườn ({activeRegionDef.shortName})
        </button>
        <button
          onClick={() => setSubView('map')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            subView === 'map' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          Bản đồ thế giới (5 vùng)
        </button>
        <button
          onClick={() => setSubView('journal')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            subView === 'journal' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          Sổ vùng đất
        </button>
      </div>

      {subView !== 'garden' && (
        <WorldMapPanel
          state={state}
          mode={subView}
          onSelectRegion={onSelectRegion}
          onUnlockRegion={onUnlockRegion}
          onClaimMission={onClaimRegionMission}
          onEnterGarden={() => setSubView('garden')}
        />
      )}

      {subView === 'garden' && (
      <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)] tabular-nums">
            {activeRegionDef.regionName} ({state.plots.length}/{activeRegionDef.maxPlots} luống)
          </h2>
          <p className="text-sm text-[var(--mut)]">
            {ecoEnv.weatherName} ({ecoEnv.currentTemperature}°C) · {wInfo.desc}
            {state.plots.some(Boolean) && (
              <span className="ml-1.5 text-[var(--ink)] font-medium tabular-nums">
                · Rất hợp {compatIdealCount} · Hợp {compatGoodCount}
                {compatHarshCount > 0 ? ` · Khắc nghiệt ${compatHarshCount}` : ''}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {thirstyCount > 0 && (
            <button
              onClick={onWaterAll}
              disabled={state.water <= 0}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs sm:text-sm font-semibold shadow-[0_3px_0_#0369a1] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <Droplets className="w-4 h-4" />
              Tưới tất cả
            </button>
          )}
          {ripeCount > 0 && (
            <button
              onClick={onHarvestAll}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--green)] text-white text-xs sm:text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] cursor-pointer whitespace-nowrap"
            >
              <Scissors className="w-4 h-4" />
              Thu hoạch ({ripeCount})
            </button>
          )}
          {threatCount > 0 && (
            <button
              onClick={onCureAllThreats}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-semibold shadow-[0_3px_0_#9f1239] cursor-pointer whitespace-nowrap"
            >
              <AlertTriangle className="w-4 h-4" />
              Trị sâu ({threatCount})
            </button>
          )}
          {emptyCount > 0 && (
            <button
              onClick={onQuickSowCompatible}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs sm:text-sm font-semibold shadow-[0_3px_0_#0f766e] cursor-pointer whitespace-nowrap"
            >
              <Sprout className="w-4 h-4" />
              Gieo hợp trời ({emptyCount})
            </button>
          )}
          {state.plots.length < activeRegionDef.maxPlots && (
            <button
              onClick={onUnlockPlot}
              disabled={state.coin < nextUnlockCost}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper)] text-[var(--ink)] text-xs sm:text-sm font-semibold border border-[var(--line)] shadow-[0_3px_0_var(--line)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Mở ô #{state.plots.length + 1} ({nextUnlockCost} xu)
            </button>
          )}
        </div>
      </div>

      {/* Season & Climate Dashboard (P1 EcoSystem Engine) */}
      <SeasonDashboard state={state} />

      {/* Living Ecosystem Overview (P2 Biodiversity, Pollination, Pest/Disease Pressure & Events) */}
      <EcosystemOverviewPanel
        state={state}
        reducedEffects={reducedEffects}
        onToggleReducedEffects={toggleReducedEffects}
      />

      {/* AFK / Idle Mode Bar */}
      <section
        className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
          state.afk.enabled
            ? 'bg-emerald-500/10 border-emerald-500/45'
            : 'bg-[var(--paper)] border-[var(--line)]'
        }`}
      >
        <div className="space-y-1">
          <div className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-2">
            {state.afk.enabled ? 'Chế độ treo máy đang bật' : 'Chế độ treo máy (AFK)'}
          </div>
          <p className="text-xs text-[var(--mut)]">
            Tự động chăm vườn ngay cả khi bạn thu nhỏ hoặc tắt trình duyệt (dùng nước từ bể).
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[var(--ink)]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={state.afk.autoWater}
                onChange={(e) => onUpdateAfk({ autoWater: e.target.checked })}
                className="accent-[var(--green)]"
              />
              Tự tưới thông minh (&lt;30% bật · &gt;90% ngừng)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={state.afk.autoHarvest}
                onChange={(e) => onUpdateAfk({ autoHarvest: e.target.checked })}
                className="accent-[var(--green)]"
              />
              Tự thu hoạch
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={state.afk.autoReplant}
                disabled={!state.afk.autoHarvest}
                onChange={(e) => onUpdateAfk({ autoReplant: e.target.checked })}
                className="accent-[var(--green)]"
              />
              Tự gieo lại cùng loài
            </label>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('guide')}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            Sách chăm cây
          </button>
          <button
            onClick={() =>
              onUpdateAfk({
                enabled: !state.afk.enabled,
                startedAt: !state.afk.enabled ? Date.now() : 0,
              })
            }
            className={`btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap ${
              state.afk.enabled
                ? 'bg-amber-500 text-white shadow-[0_3px_0_#b45309]'
                : 'bg-[var(--green)] text-white shadow-[0_3px_0_var(--green-dark)]'
            }`}
          >
            {state.afk.enabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {state.afk.enabled ? 'Tắt treo máy' : 'Bật treo máy'}
          </button>
        </div>
      </section>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {state.plots.map((plot, idx) => {
          if (!plot) {
            return (
              <div
                key={`empty-${idx}`}
                className="rounded-2xl border-4 border-[var(--wood)] shadow-[0_5px_0_var(--wood-dark)] bg-[repeating-linear-gradient(180deg,#6e4326_0px,#6e4326_18px,#5d371e_18px,#5d371e_26px)] min-h-[300px] flex flex-col items-center justify-center gap-3 p-5 text-center"
              >
                <span className="text-xs font-medium text-amber-100/80">Ô đất trống #{idx + 1}</span>
                <button
                  onClick={() => onPickSeed(idx)}
                  className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--paper)] text-[var(--ink)] font-semibold text-sm shadow-[0_4px_0_var(--line)] cursor-pointer"
                >
                  <Sprout className="w-4 h-4 text-[var(--green)]" />
                  Gieo hạt giống
                </button>
              </div>
            );
          }

          const def = PLANTS[plot.id];
          const tier = TIERS[def.tier];
          const pct = Math.min(100, Math.round((plot.growth / def.days) * 100));
          const ripe = plot.growth >= def.days && plot.health > 0;
          const dead = plot.health <= 0;
          const speed = getGrowthSpeed(state, plot.id, weather);
          const remDays = Math.max(0, (def.days - plot.growth) / speed);
          const status = dead
            ? { label: 'Đã héo', cls: 'text-rose-700 dark:text-rose-400' }
            : ripe
              ? { label: 'Sẵn sàng thu hoạch', cls: 'text-emerald-700 dark:text-emerald-400 font-semibold' }
              : plot.moist < 30
                ? { label: 'Đang khát nước', cls: 'text-amber-700 dark:text-amber-400 font-semibold' }
                : plot.moist > 90
                  ? { label: 'Đang úng nước', cls: 'text-sky-700 dark:text-sky-400 font-semibold' }
                  : { label: `Còn ~${remDays.toFixed(1)} ngày`, cls: 'text-[var(--mut)]' };

          const compat = getWeatherCompatibility(plot.id, weather);
          const plotSoil = getPlotSoil(state, idx);
          const ecoCompat = evaluatePlotCompatibility(state, idx, plot.id);
          const evoStars = getEvolutionStars(state, plot.id);
          const compatCls =
            ecoCompat && ecoCompat.score >= 75
              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
              : ecoCompat && ecoCompat.score >= 50
                ? 'text-amber-700 dark:text-amber-400 font-medium'
                : 'text-rose-700 dark:text-rose-400 font-semibold';
          const threatDef = plot.threat ? THREATS[plot.threat.id] : null;
          const isFilling = Boolean(state.autoWaterActive?.[String(idx)]);

          return (
            <div
              key={`plot-${idx}`}
              className={`rounded-2xl border-4 bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-2.5 flex flex-col gap-2 ${
                def.tier === 6 ? 'tier-card-6' : ''
              } ${threatDef ? 'border-rose-600' : def.tier === 6 ? 'border-sky-400' : 'border-[var(--wood)]'}`}
            >
              <button onClick={() => onSelectPlot(idx)} className="block w-full text-left cursor-pointer group relative">
                <SceneFrame
                  sky={sky}
                  fullMoon={env.fullMoon}
                  storm={env.storm}
                  season={ecoEnv.currentSeason.id}
                  soilType={plotSoil.soilType}
                  soilMoisture={plot.moist}
                  helpers={state.helpers}
                  reducedEffects={reducedEffects}
                  regionId={activeRegionId}
                  compact
                  className="transition-transform group-hover:scale-[1.01]"
                >
                  <PlantArt
                    id={plot.id}
                    growth={plot.growth}
                    health={plot.health}
                    watered={plot.moist >= 30}
                    mutation={plot.mutation}
                    leafHue={plot.leafHue}
                    sway={!dead}
                    className="w-full h-[160px]"
                  />
                </SceneFrame>
              </button>

              <div className="px-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[var(--ink)] truncate">
                    {def.n}
                    {plot.mutation && plot.mutation !== 'none' ? ` · ${MUTATIONS[plot.mutation].short}` : ''}
                  </h3>
                  <span className="text-[11px] font-semibold shrink-0" style={{ color: tier.color }}>
                    {tier.name}
                  </span>
                </div>

                {evoStars > 0 && (
                  <div className="flex items-center gap-0.5" aria-label={`${evoStars} sao tiến hoá`}>
                    {Array.from({ length: evoStars }).map((_, sIdx) => (
                      <StarBadgeIcon key={sIdx} className="w-3.5 h-3.5" />
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] gap-1">
                  <span className={status.cls}>
                    {status.label}
                    {isFilling && state.afk.enabled && state.afk.autoWater ? ' · Tự tưới' : ''}
                  </span>
                  <span className="text-[var(--mut)] tabular-nums shrink-0">
                    {pct}% · Ẩm {Math.round(plot.moist)}%
                  </span>
                </div>
                <div className={`text-[11px] tabular-nums ${compatCls}`}>
                  {SOIL_TYPES[plotSoil.soilType].shortName} · Môi trường {ecoCompat ? `${ecoCompat.score}% (${ecoCompat.label})` : compat.label}
                </div>
                {living.plots[String(idx)] && (
                  <div className="text-[11px] text-[var(--mut)] tabular-nums flex items-center justify-between gap-1">
                    <span>
                      {living.plots[String(idx)].pollination.needsPollination
                        ? `Thụ phấn ${Math.round(living.plots[String(idx)].pollination.pollinationIndex)}%`
                        : 'Không cần thụ phấn'}
                    </span>
                    <span>
                      Sâu {Math.round(living.plots[String(idx)].pestPressure)} · Bệnh {Math.round(living.plots[String(idx)].diseasePressure)}
                    </span>
                  </div>
                )}

                {threatDef && !dead && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-500/12 border border-rose-500/35 px-2.5 py-1.5 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-300 truncate">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {threatDef.name}
                    </span>
                    <button
                      onClick={() => onCureThreat(idx)}
                      disabled={state.coin < threatDef.cureCostCoin}
                      className="shrink-0 px-2 py-0.5 rounded-lg bg-rose-600 text-white font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      Chữa ({threatDef.cureCostCoin} xu)
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="h-2.5 rounded-full bg-[var(--line)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#87cc49] to-[#3f7d2e] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        plot.moist < 30 ? 'bg-amber-500' : plot.moist > 90 ? 'bg-indigo-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, plot.moist))}%` }}
                    />
                  </div>
                </div>

                <button
                  onClick={() => onSelectPlot(idx)}
                  className={`btn-tactile w-full py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                    ripe
                      ? 'bg-amber-500 text-white shadow-[0_3px_0_#b45309]'
                      : 'bg-[var(--green)] text-white shadow-[0_3px_0_var(--green-dark)]'
                  }`}
                >
                  {ripe ? 'Thu hoạch ngay' : dead ? 'Dọn luống đất' : 'Chăm sóc luống'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Habitat Manager Panel (P2 Living Ecosystem) */}
      <HabitatManagerPanel state={state} onUpgradeHabitat={onUpgradeHabitat} />

      {/* Beneficial Companion Species Panel with Wildlife Inspector */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-lg text-[var(--ink)]">
              Sinh vật hỗ trợ luống đất
            </h3>
            <p className="text-xs text-[var(--mut)]">
              Chọn từng loài để xem hồ sơ sinh thái, chu kỳ ngày/đêm, sinh cảnh ưa thích và mục tiêu tương tác thực tế.
            </p>
          </div>
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            Tốc độ +{Math.round((getHelperGrowthMult(state) - 1) * 100) + legacyBuffs.growth}% · Giữ ẩm +
            {Math.round((1 - getHelperMoistSaveMult(state)) * 100) + legacyBuffs.moist}% · Thụ phấn +{pollinator.mutationPct}%
          </div>
        </div>
        {(state.legacyPlants?.length || 0) > 0 && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3.5 py-2 text-xs text-[var(--ink)] tabular-nums">
            Hiệu ứng Cây Di Sản đang bật ({state.legacyPlants.length} cây): Lớn +{legacyBuffs.growth}% · Đột biến +{legacyBuffs.mutation}% · Giữ ẩm +{legacyBuffs.moist}% · Kháng bệnh +{legacyBuffs.resist}% · Giá bán +{legacyBuffs.sell}%
          </div>
        )}

        {selectedHelper && (
          <WildlifeInspectorCard
            state={state}
            helperKey={selectedHelper}
            onClose={() => setSelectedHelper(null)}
          />
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HELPER_KEYS.map((key) => {
            const hDef = HELPERS[key];
            const profile = HELPER_ECO_PROFILES[key];
            const activity = computeHelperActivity(key, ecoEnv, living.habitats);
            const owned = state.helpers?.[key] || 0;
            const maxed = owned >= hDef.maxCount;
            const cost = Math.round(hDef.costCoin * (1 + owned * 0.35));
            const isSelected = selectedHelper === key;
            const targetHint = profile.interactionTargets.plants
              ? 'Thụ phấn cây ra hoa'
              : profile.interactionTargets.soil
                ? 'Cải tạo đất P1'
                : profile.interactionTargets.pests?.length
                  ? `Săn: ${profile.interactionTargets.pests.map((cid) => THREATS[cid].name).join(', ')}`
                  : 'Giám sát sinh thái đêm';

            return (
              <div
                key={key}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                  isSelected
                    ? 'bg-emerald-500/8 border-[var(--green)]'
                    : 'bg-[var(--paper-alt)] border-[var(--line)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedHelper((cur) => (cur === key ? null : key))}
                  className="text-left space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 font-display font-bold text-sm text-[var(--ink)]">
                      {HELPER_ICONS[key]}
                      <span>{hDef.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                      {owned}/{hDef.maxCount}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--green)]">
                    {profile.roleLabel} · {activity.status === 'active' ? 'Hoạt động' : activity.status === 'reduced' ? 'Giảm hiệu quả' : 'Đang nghỉ'}
                  </div>
                  <p className="text-xs text-[var(--mut)] leading-relaxed">{hDef.desc}</p>
                  <div className="text-[11px] font-medium text-[var(--ink)]">
                    {targetHint}
                  </div>
                </button>
                <button
                  onClick={() => onAdoptHelper(key)}
                  disabled={maxed || state.coin < cost}
                  className="btn-tactile w-full py-1.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer"
                >
                  {maxed ? 'Đã tối đa' : `Thả vào vườn (${cost} xu)`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      </>
      )}
    </div>
  );
};

interface SeedPickerViewProps {
  state: GameState;
  plotIndex: number;
  onSow: (plantId: string, specimen?: PlantSpecimen) => void;
  onBack: () => void;
}

export const SeedPickerView: React.FC<SeedPickerViewProps> = ({
  state,
  plotIndex,
  onSow,
  onBack,
}) => {
  const [tierFilter, setTierFilter] = useState<number>(-1);
  const [compatOnly, setCompatOnly] = useState(false);
  const weather = getWeatherAt(state.t);
  const ownedIds = Object.keys(state.lv)
    .filter((id) => {
      if (!PLANTS[id]) return false;
      if (tierFilter !== -1 && PLANTS[id].tier !== tierFilter) return false;
      if (compatOnly) {
        const lvl = getWeatherCompatibility(id, weather).level;
        return lvl === 'ideal' || lvl === 'good';
      }
      return true;
    })
    .sort((a, b) => {
      const ca = getWeatherCompatibility(a, weather).speedMult;
      const cb = getWeatherCompatibility(b, weather).speedMult;
      return cb - ca || PLANTS[b].tier - PLANTS[a].tier || PLANTS[a].days - PLANTS[b].days;
    });
  const sowableSpecs = (state.specimens || []).filter(
    (s) => PLANTS[s.speciesId] && !s.listed && !s.inAuction
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="btn-tactile p-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] shadow-[0_2px_0_var(--line)] cursor-pointer"
            aria-label="Quay lại vườn"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-2xl font-extrabold text-[var(--ink)]">Chọn hạt giống — Ô #{plotIndex + 1}</h2>
            <p className="text-xs text-[var(--mut)]">
              Cây cấp càng cao phát triển càng lâu nhưng bán được rất nhiều xu &amp; tinh chất.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        <button
          onClick={() => setTierFilter(-1)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            tierFilter === -1 ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          Tất cả ({Object.keys(state.lv).length})
        </button>
        {TIERS.map((t) => {
          const cnt = Object.keys(state.lv).filter((id) => PLANTS[id]?.tier === t.index).length;
          if (cnt === 0) return null;
          return (
            <button
              key={t.index}
              onClick={() => setTierFilter(t.index)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tierFilter === t.index ? 'text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
              style={tierFilter === t.index ? { backgroundColor: t.color } : undefined}
            >
              {t.name} ({cnt})
            </button>
          );
        })}
        <button
          onClick={() => setCompatOnly((v) => !v)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            compatOnly ? 'bg-teal-600 text-white' : 'text-teal-700 dark:text-teal-300 hover:bg-teal-500/10'
          }`}
        >
          Hợp trời: {WEATHER_INFO[weather].name}
        </button>
      </div>

      {sowableSpecs.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[var(--ink)]">
              Hạt giống cá thể lai tạo (F1–Fn)
            </h3>
            <span className="text-xs text-[var(--mut)]">
              Gieo trực tiếp để thấy hiệu ứng đột biến &amp; sắc lá trên luống đất
            </span>
          </div>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {sowableSpecs.slice(0, 8).map((spec) => {
              const def = PLANTS[spec.speciesId];
              const mut = MUTATIONS[spec.mutation || 'none'];
              return (
                <div
                  key={spec.id}
                  className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-2.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <SceneFrame sky={getSkyMode(state.t)} compact>
                      <PlantArt
                        id={spec.speciesId}
                        mutation={spec.mutation}
                        leafHue={spec.leafHue}
                        className="w-full h-[110px]"
                      />
                    </SceneFrame>
                    <div className="px-1 pt-2 space-y-0.5">
                      <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                        {spec.nickname}
                      </div>
                      <div className="text-[11px] text-[var(--mut)] tabular-nums">
                        {mut.name} · Thuần {spec.purity}% · {def.n}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onSow(spec.speciesId, spec)}
                    className="btn-tactile w-full py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold shadow-[0_2px_0_#581c87] cursor-pointer"
                  >
                    Gieo cá thể
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {ownedIds.map((id) => {
          const def = PLANTS[id];
          const tier = TIERS[def.tier];
          const compat = getWeatherCompatibility(id, weather);
          const evoStars = getEvolutionStars(state, id);
          const speed = getGrowthSpeed(state, id, weather) * compat.speedMult;
          const estDays = (def.days / speed).toFixed(1);
          const sky = getSkyMode(state.t);

          return (
            <div
              key={id}
              className={`rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-2.5 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-2 ${
                def.tier === 6 ? 'tier-card-6 border-sky-400/70' : ''
              }`}
            >
              <div>
                <SceneFrame sky={sky} compact>
                  <PlantArt id={id} className="w-full h-[120px]" />
                </SceneFrame>
                <div className="px-1 pt-2 space-y-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <h3 className="font-display font-bold text-sm text-[var(--ink)] truncate">{def.n}</h3>
                    <span className="text-[11px] font-semibold shrink-0" style={{ color: tier.color }}>
                      {tier.name}
                    </span>
                  </div>
                  {evoStars > 0 && (
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: evoStars }).map((_, sIdx) => (
                        <StarBadgeIcon key={sIdx} className="w-3 h-3" />
                      ))}
                    </div>
                  )}
                  <div className="text-[11px] text-[var(--mut)] tabular-nums">
                    ~{estDays} ngày · {MATERIAL_KEYS.map((k) => `${MATERIALS[k].short}${def.mix[k]}`).join('-')}
                  </div>
                  <div
                    className={`text-[11px] font-medium ${
                      compat.level === 'ideal'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : compat.level === 'good'
                          ? 'text-teal-700 dark:text-teal-400'
                          : compat.level === 'harsh'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-[var(--mut)]'
                    }`}
                  >
                    {compat.label}
                  </div>
                </div>
              </div>
              <button
                onClick={() => onSow(id)}
                className="btn-tactile w-full py-2 rounded-xl bg-[var(--green)] text-white text-xs font-semibold shadow-[0_3px_0_var(--green-dark)] cursor-pointer"
              >
                Gieo ngay
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface PlantCareViewProps {
  state: GameState;
  plotIndex: number;
  onBack: () => void;
  onWater: () => void;
  onHarvest: () => void;
  onPull: () => void;
  onFeedBag: (bagId: string) => void;
  onFeedUniversal: () => void;
  onUseFertilizer: (fertKey: FertilizerKey) => void;
  onUseBoost: () => void;
  onCureThreat: (plotIdx: number) => void;
  onSwitchSoil: (plotIdx: number, soilType: SoilTypeKey) => void;
  onGoMix: () => void;
}

export const PlantCareView: React.FC<PlantCareViewProps> = ({
  state,
  plotIndex,
  onBack,
  onWater,
  onHarvest,
  onPull,
  onFeedBag,
  onFeedUniversal,
  onUseFertilizer,
  onUseBoost,
  onCureThreat,
  onSwitchSoil,
  onGoMix,
}) => {
  const [confirmPull, setConfirmPull] = useState(false);
  const plot = state.plots[plotIndex];
  if (!plot) {
    return (
      <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-8 text-center space-y-3">
        <p className="text-[var(--mut)]">Ô đất này đang trống.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[var(--green)] text-white text-sm font-semibold cursor-pointer"
        >
          Quay lại khu vườn
        </button>
      </div>
    );
  }

  const def = PLANTS[plot.id];
  const tier = TIERS[def.tier];
  const sky = getSkyMode(state.t);
  const weather = getWeatherAt(state.t);
  const pct = Math.min(100, Math.round((plot.growth / def.days) * 100));
  const ripe = plot.growth >= def.days && plot.health > 0;
  const dead = plot.health <= 0;
  const levels = getTraitLevels(state, plot.id);
  const speed = getGrowthSpeed(state, plot.id, weather);
  const canFeedToday = state.t - plot.fed >= 24;
  const hoursUntilFeed = Math.max(0, Math.ceil(24 - (state.t - plot.fed)));
  const remainingDays = Math.max(0, (def.days - plot.growth) / speed);

  const handlePullClick = () => {
    if (!confirmPull) {
      setConfirmPull(true);
      setTimeout(() => setConfirmPull(false), 4000);
      return;
    }
    setConfirmPull(false);
    onPull();
  };

  const env = getMutationEnvironment(state.t);
  const ecoEnv = getEnvironmentState(state.t);
  const plotSoil = getPlotSoil(state, plotIndex);
  const compat = getWeatherCompatibility(plot.id, weather);
  const evoStars = getEvolutionStars(state, plot.id);
  const spTrait = getSpecialTraitForPlant(state, plot.id);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="btn-tactile p-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] shadow-[0_2px_0_var(--line)] cursor-pointer"
          aria-label="Quay lại khu vườn"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-extrabold text-[var(--ink)]">
              {def.n}
              {plot.mutation && plot.mutation !== 'none' ? ` · ${MUTATIONS[plot.mutation].name}` : ''}
            </h2>
            <span className="text-sm font-semibold" style={{ color: tier.color }}>
              {tier.name}
            </span>
            {evoStars > 0 && (
              <span className="inline-flex items-center gap-0.5">
                {Array.from({ length: evoStars }).map((_, idx) => (
                  <StarBadgeIcon key={idx} className="w-4 h-4" />
                ))}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--mut)] tabular-nums">
            Ô #{plotIndex + 1} · Thời tiết: {WEATHER_INFO[weather].name} ({compat.label}) · Tốc độ {Math.round(speed * compat.speedMult * 100)}%
            {spTrait ? ` · Đặc tính: ${spTrait.name}` : ''}
            {!ripe && !dead && ` · Còn ${remainingDays.toFixed(1)} ngày`}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_6px_0_var(--wood-dark)] p-3">
          <SceneFrame
            sky={sky}
            fullMoon={env.fullMoon}
            storm={env.storm}
            season={ecoEnv.currentSeason.id}
            soilType={plotSoil.soilType}
            soilMoisture={plot.moist}
            helpers={state.helpers}
            className="min-h-[300px] sm:min-h-[360px] flex items-end justify-center"
          >
            <PlantArt
              id={plot.id}
              growth={plot.growth}
              health={plot.health}
              watered={plot.moist >= 30}
              mutation={plot.mutation}
              leafHue={plot.leafHue}
              sway={!dead}
              className="w-full max-w-[330px] h-auto"
            />
          </SceneFrame>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--ink)]">Tiến độ sinh trưởng</span>
                <span className="font-bold text-[var(--green)] tabular-nums">
                  {plot.growth.toFixed(1)} / {def.days} ngày ({pct}%)
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-[var(--line)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#87cc49] to-[#3f7d2e] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--ink)]">Độ ẩm đất</span>
                <span className="font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {Math.round(plot.moist)}% (tốt: 30–90%)
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-[var(--line)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    plot.moist < 30 ? 'bg-amber-500' : plot.moist > 90 ? 'bg-indigo-500' : 'bg-sky-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, plot.moist))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm pt-1">
              <span className="font-semibold text-[var(--ink)]">Sức khỏe</span>
              <div className="flex items-center gap-1">
                {dead ? (
                  <span className="font-semibold text-rose-600">Đã héo úa</span>
                ) : (
                  [1, 2, 3, 4, 5].map((n) => (
                    <Heart
                      key={n}
                      className={`w-4 h-4 ${
                        n <= Math.ceil(plot.health) ? 'text-rose-500 fill-rose-500' : 'text-[var(--line)]'
                      }`}
                    />
                  ))
                )}
              </div>
            </div>

            {plot.threat && !dead && (
              <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    {THREATS[plot.threat.id].kind}: {THREATS[plot.threat.id].name}
                  </div>
                  <p className="text-[var(--mut)]">{THREATS[plot.threat.id].desc}</p>
                  <p className="text-[11px] text-[var(--ink)] font-medium">{getThreatCounterDescription(plot.threat.id)}</p>
                </div>
                <button
                  onClick={() => onCureThreat(plotIndex)}
                  disabled={state.coin < THREATS[plot.threat.id].cureCostCoin}
                  className="btn-tactile px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  Chữa ngay ({THREATS[plot.threat.id].cureCostCoin} xu)
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[var(--line)]">
              {ripe && !dead ? (
                <button
                  onClick={onHarvest}
                  className="btn-tactile flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold shadow-[0_4px_0_#b45309] cursor-pointer"
                >
                  <Scissors className="w-4 h-4" />
                  Thu hoạch (+vé quay)
                </button>
              ) : (
                <button
                  onClick={onWater}
                  disabled={state.water <= 0 || dead || ripe}
                  className="btn-tactile flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold shadow-[0_4px_0_#0369a1] disabled:opacity-45 cursor-pointer"
                >
                  <DropIcon className="w-4 h-4" />
                  Tưới nước
                </button>
              )}

              <button
                onClick={onUseBoost}
                disabled={state.boost <= 0 || dead || ripe}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold shadow-[0_4px_0_#0f766e] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <BoostIcon className="w-4 h-4" />
                Tăng tốc ({state.boost})
              </button>

              <button
                onClick={handlePullClick}
                className={`btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap ${
                  confirmPull
                    ? 'bg-rose-600 text-white shadow-[0_4px_0_#9f1239]'
                    : 'bg-[var(--paper-alt)] text-[var(--mut)] border border-[var(--line)] shadow-[0_3px_0_var(--line)]'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                {confirmPull ? 'Bấm lần nữa' : 'Nhổ cây'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">Bón phân</h3>
              <span className="text-xs text-[var(--mut)]">
                {canFeedToday ? 'Sẵn sàng bón hôm nay' : `Còn ${hoursUntilFeed} giờ nữa`}
              </span>
            </div>

            <p className="text-xs text-[var(--mut)]">
              {state.books.npk_compost ? (
                <>
                  Công thức chuẩn (theo sách):{' '}
                  <strong className="text-[var(--ink)]">
                    {formatRecipe(def.mix)} ({MATERIAL_KEYS.map((k) => `${MATERIALS[k].short}${def.mix[k]}`).join('-')})
                  </strong>
                  . {def.tip}
                </>
              ) : (
                <>Công thức gợi ý: <strong className="text-[var(--ink)]">{formatRecipe(def.mix)}</strong>. {def.tip}</>
              )}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={onFeedUniversal}
                disabled={state.universal <= 0 || !canFeedToday || dead || ripe}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold shadow-[0_3px_0_#92400e] disabled:opacity-40 cursor-pointer"
              >
                <UniversalBagIcon className="w-4 h-4" />
                Phân vạn năng ({state.universal})
              </button>

              {state.bags.map((bag) => {
                const isReady = bag.ready <= state.t;
                const isPerfect = MATERIAL_KEYS.every((k) => bag.r[k] === def.mix[k]);
                return (
                  <button
                    key={bag.id}
                    onClick={() => onFeedBag(bag.id)}
                    disabled={!isReady || !canFeedToday || dead || ripe}
                    className={`btn-tactile px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-40 ${
                      isPerfect
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                        : 'bg-[var(--paper-alt)] border-[var(--line)] text-[var(--ink)]'
                    }`}
                  >
                    {formatRecipe(bag.r)}
                    {isReady ? (isPerfect ? ' · Hợp!' : '') : ` (${Math.ceil(bag.ready - state.t)}g)`}
                  </button>
                );
              })}

              {state.bags.length === 0 && (
                <button
                  onClick={onGoMix}
                  className="btn-tactile px-3.5 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
                >
                  Đi trộn phân mới
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--line)] space-y-2">
              <div className="text-xs font-semibold text-[var(--mut)]">
                Phân chuyên dụng (Hoá học · Sinh học · Khoáng · Hữu cơ tinh chọn):
              </div>
              <div className="flex flex-wrap gap-2">
                {FERTILIZER_KEYS.map((fk) => {
                  const fDef = FERTILIZERS[fk];
                  const qty = state.fertilizers?.[fk] || 0;
                  return (
                    <button
                      key={fk}
                      onClick={() => onUseFertilizer(fk)}
                      disabled={qty <= 0 || dead || ripe}
                      className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
                      title={fDef.desc}
                    >
                      <ResourceIcon type={fk} className="w-4 h-4" />
                      {fDef.name} ({qty})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[var(--mut)] flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
              {TRAITS.map((tr) => (
                <span key={tr.index}>
                  <strong className="text-[var(--ink)]">{tr.code}</strong> {levels[tr.index]}/5
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--mut)] tabular-nums">
              <CoinIcon className="w-4 h-4" />
              Giá gốc {TIERS[def.tier].basePrice} xu
            </span>
          </div>
        </div>
      </div>

      {/* P2 Living Ecosystem: Plot Pollination, Pest & Disease Pressures */}
      <PlotEcologyStrip state={state} plotIndex={plotIndex} />

      {/* P1 EcoSystem Engine: Soil Inspector & Plant Compatibility Panels */}
      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <SoilInspectorPanel state={state} plotIndex={plotIndex} onSwitchSoil={onSwitchSoil} />
        <PlantCompatibilityPanel state={state} plotIndex={plotIndex} />
      </div>
    </div>
  );
};
