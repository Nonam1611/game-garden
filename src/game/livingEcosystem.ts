import { HELPERS, HELPER_KEYS, PLANTS, THREATS } from './data.ts';
import { getEnvironmentState, getPlotSoil } from './ecosystem.ts';
import type {
  BiodiversityLevel,
  BiodiversityReport,
  CoverageGroup,
  EcologicalEvent,
  EcologicalEventType,
  EcologicalSimulationLog,
  EnvironmentState,
  FloweringStage,
  GameState,
  HabitatDef,
  HabitatKey,
  HabitatState,
  HelperEcologicalProfile,
  HelperInteraction,
  HelperKey,
  LivingEcosystemConfig,
  LivingEcosystemState,
  PlotEcologicalState,
  PlotSoilState,
  PlotState,
  PollinationState,
  ThreatCategory,
  ThreatKey,
} from './types';

export const LIVING_ECOSYSTEM_SCHEMA_VERSION = 1;
export const MAX_LIVING_LOGS = 20;
export const MAX_EVENT_HISTORY = 16;

export const DEFAULT_LIVING_CONFIG: LivingEcosystemConfig = {
  biodiversityWeights: {
    plantDiversity: 0.2,
    helperDiversity: 0.18,
    habitatDiversity: 0.16,
    pollinationActivity: 0.14,
    ecologicalBalance: 0.18,
    soilEcosystemHealth: 0.14,
  },
  zoneAssignments: {
    zone_a: [0, 1, 2, 3, 4, 5],
    zone_b: [6, 7, 8, 9, 10, 11],
  },
  maxActiveEvents: 2,
  maxPollinationBonusPct: 12,
  maxPestReductionPerHour: 8.5,
  maxDiseaseMitigationFactor: 0.35, // grounded limit: helpers never replace fungicide/treatment
  eventCooldownHours: 36,
};

/** Strict ecological classification separating insect pests from fungal/environmental diseases. */
export const THREAT_CATEGORIES: Record<ThreatKey, ThreatCategory> = {
  sau_la: 'pest',
  rep_sap: 'pest',
  bo_tri: 'pest',
  nam_moc: 'disease',
  dao_on: 'disease',
  thoi_re: 'disease',
};

export const PEST_THREAT_KEYS: ThreatKey[] = ['sau_la', 'rep_sap', 'bo_tri'];
export const DISEASE_THREAT_KEYS: ThreatKey[] = ['nam_moc', 'dao_on', 'thoi_re'];

export const HABITAT_KEYS: HabitatKey[] = [
  'pollinator_garden',
  'soil_habitat',
  'pond_wetland',
  'wildlife_shelter',
];

export const HABITAT_DEFS: Record<HabitatKey, HabitatDef> = {
  pollinator_garden: {
    id: 'pollinator_garden',
    name: 'Vườn hoa thụ phấn',
    shortName: 'Vườn hoa',
    supportedSpecies: ['ong_mat', 'buom_phan'],
    baseCoverageGroup: 'zone_a',
    maxLevel: 5,
    buildCostCoin: 65,
    upgradeBaseCoin: 80,
    desc: 'Thu hút ong mật và bướm phấn, hỗ trợ thụ phấn và nâng cao đa dạng sinh học.',
    ecologicalBenefit: 'Tăng chỉ số thụ phấn và mở rộng phạm vi hoạt động lên toàn vườn từ cấp 3.',
  },
  soil_habitat: {
    id: 'soil_habitat',
    name: 'Ổ đất hữu cơ',
    shortName: 'Ổ đất',
    supportedSpecies: ['giun_dat'],
    baseCoverageGroup: 'all',
    maxLevel: 5,
    buildCostCoin: 55,
    upgradeBaseCoin: 70,
    desc: 'Môi trường giàu mùn giúp giun đất phân giải chất hữu cơ và cải thiện độ thoáng khí.',
    ecologicalBenefit: 'Giữ ổn định cấu trúc đất và tăng nhẹ khả năng thoát nước trên luống đất.',
  },
  pond_wetland: {
    id: 'pond_wetland',
    name: 'Ao & đất ngập nước',
    shortName: 'Ao nhỏ',
    supportedSpecies: ['ech_xanh'],
    baseCoverageGroup: 'zone_b',
    maxLevel: 5,
    buildCostCoin: 75,
    upgradeBaseCoin: 90,
    desc: 'Tạo sinh cảnh ẩm tự nhiên cho ếch xanh cư trú và kiểm soát côn trùng hại.',
    ecologicalBenefit: 'Không tự tăng độ ẩm mọi luống đất; hỗ trợ ếch xanh hoạt động ổn định hơn.',
  },
  wildlife_shelter: {
    id: 'wildlife_shelter',
    name: 'Nhà trú sinh vật',
    shortName: 'Nhà trú',
    supportedSpecies: ['chim_se', 'cu_meo'],
    baseCoverageGroup: 'all',
    maxLevel: 5,
    buildCostCoin: 85,
    upgradeBaseCoin: 100,
    desc: 'Chỗ trú ẩn cho chim sẻ ban ngày và cú mèo tuần tra ban đêm.',
    ecologicalBenefit: 'Tăng khả năng giám sát sinh thái và phát hiện sớm áp lực sâu hại.',
  },
};

/** Reclassified, ecologically grounded profiles for all 7 existing helpers. */
export const HELPER_ECO_PROFILES: Record<HelperKey, HelperEcologicalProfile> = {
  giun_dat: {
    helperId: 'giun_dat',
    roleLabel: 'Cải tạo đất & phân giải hữu cơ',
    preferredHabitat: 'soil_habitat',
    activityPeriod: 'both',
    environmentalRequirement: { minTempC: 10, maxTempC: 34, maxRainfall: 10, minMoisture: 25, minOrganicMatter: 25 },
    interactionTargets: { soil: true },
    interactionStrength: 0.22,
    populationLimit: HELPERS.giun_dat.maxCount,
    coverageGroup: 'all',
    ecologicalContribution: 'Làm tơi xốp đất, hỗ trợ phân giải mùn và cải thiện thoát nước (không thay thuốc chữa bệnh).',
  },
  chim_se: {
    helperId: 'chim_se',
    roleLabel: 'Kiểm soát côn trùng ban ngày',
    preferredHabitat: 'wildlife_shelter',
    activityPeriod: 'day',
    environmentalRequirement: { minTempC: 8, maxTempC: 38, maxRainfall: 3.8 },
    interactionTargets: { pests: ['sau_la', 'bo_tri'] },
    interactionStrength: 0.28,
    populationLimit: HELPERS.chim_se.maxCount,
    coverageGroup: 'all',
    ecologicalContribution: 'Săn sâu ăn lá và bọ trĩ vào ban ngày trên nhiều luống cùng khu vực.',
  },
  bo_rua: {
    helperId: 'bo_rua',
    roleLabel: 'Thiên địch săn rệp sáp & bọ trĩ',
    preferredHabitat: 'pollinator_garden',
    activityPeriod: 'day',
    environmentalRequirement: { minTempC: 14, maxTempC: 36, maxRainfall: 3.2 },
    interactionTargets: { pests: ['rep_sap', 'bo_tri'] },
    interactionStrength: 0.34,
    populationLimit: HELPERS.bo_rua.maxCount,
    coverageGroup: 'zone_a',
    ecologicalContribution: 'Tập trung kiểm soát rệp sáp và bọ trĩ khi mật độ tăng cao.',
  },
  ong_mat: {
    helperId: 'ong_mat',
    roleLabel: 'Thụ phấn chính ban ngày',
    preferredHabitat: 'pollinator_garden',
    activityPeriod: 'day',
    environmentalRequirement: { minTempC: 15, maxTempC: 37, maxRainfall: 2.4 },
    interactionTargets: { plants: 'flowering' },
    interactionStrength: 0.38,
    populationLimit: HELPERS.ong_mat.maxCount,
    coverageGroup: 'zone_a',
    ecologicalContribution: 'Thụ phấn khi cây ra hoa, giúp đậu quả và nâng chất lượng (không chữa nấm bệnh).',
  },
  buom_phan: {
    helperId: 'buom_phan',
    roleLabel: 'Thụ phấn & đa dạng sinh học',
    preferredHabitat: 'pollinator_garden',
    activityPeriod: 'day',
    environmentalRequirement: { minTempC: 16, maxTempC: 36, maxRainfall: 2.0 },
    interactionTargets: { plants: 'flowering' },
    interactionStrength: 0.28,
    populationLimit: HELPERS.buom_phan.maxCount,
    coverageGroup: 'all',
    ecologicalContribution: 'Hoạt động mạnh khi nắng đẹp, góp phần thụ phấn tự nhiên và tăng đa dạng sinh học.',
  },
  ech_xanh: {
    helperId: 'ech_xanh',
    roleLabel: 'Kiểm soát côn trùng vùng ẩm',
    preferredHabitat: 'pond_wetland',
    activityPeriod: 'both',
    environmentalRequirement: { minTempC: 14, maxTempC: 35, maxRainfall: 10, minMoisture: 35 },
    interactionTargets: { pests: ['sau_la', 'rep_sap', 'bo_tri'] },
    interactionStrength: 0.26,
    populationLimit: HELPERS.ech_xanh.maxCount,
    coverageGroup: 'zone_b',
    ecologicalContribution: 'Hiệu quả cao quanh khu ẩm và ao nhỏ; săn côn trùng hại (không chữa thối rễ nấm).',
  },
  cu_meo: {
    helperId: 'cu_meo',
    roleLabel: 'Giám sát sinh thái ban đêm',
    preferredHabitat: 'wildlife_shelter',
    activityPeriod: 'night',
    environmentalRequirement: { minTempC: 6, maxTempC: 34, maxRainfall: 4.5 },
    interactionTargets: { monitoring: true, pests: ['sau_la'] },
    interactionStrength: 0.3,
    populationLimit: HELPERS.cu_meo.maxCount,
    coverageGroup: 'all',
    ecologicalContribution: 'Tuần tra ban đêm, phát hiện sớm bất ổn và giảm nhẹ tốc độ bùng phát sâu hại.',
  },
};

export const ECOLOGICAL_EVENT_META: Record<
  EcologicalEventType,
  { name: string; desc: string; defaultDuration: number; affectedSpecies: HelperKey[]; rewardSummary?: string }
> = {
  pollinator_bloom: {
    name: 'Mùa hoa rộ thụ phấn',
    desc: 'Nhiều luống đồng loạt nở hoa khiến ong mật và bướm phấn hoạt động sôi nổi.',
    defaultDuration: 18,
    affectedSpecies: ['ong_mat', 'buom_phan'],
    rewardSummary: '+18% hiệu quả thụ phấn trong sự kiện',
  },
  beneficial_visit: {
    name: 'Sinh vật có lợi ghé thăm',
    desc: 'Sinh cảnh phù hợp thu hút thêm đàn thiên địch và loài thụ phấn ghé vườn.',
    defaultDuration: 24,
    affectedSpecies: ['bo_rua', 'chim_se', 'buom_phan'],
    rewardSummary: '+15% hiệu quả thiên địch tạm thời',
  },
  pest_outbreak: {
    name: 'Áp lực sâu hại gia tăng',
    desc: 'Thời tiết thất thường khiến mật độ sâu ăn lá, rệp sáp và bọ trĩ tăng nhanh hơn.',
    defaultDuration: 16,
    affectedSpecies: ['chim_se', 'bo_rua', 'ech_xanh'],
    rewardSummary: 'Giữ cây khỏe sẽ kích hoạt phục hồi sinh thái',
  },
  ecosystem_recovery: {
    name: 'Phục hồi hệ sinh thái',
    desc: 'Đất ổn định và thiên địch hoạt động hiệu quả giúp cả khu vườn dần lấy lại cân bằng.',
    defaultDuration: 20,
    affectedSpecies: ['giun_dat', 'cu_meo'],
    rewardSummary: 'Giảm nhanh áp lực sâu bệnh & hồi phục sức khỏe cây',
  },
  seasonal_migration: {
    name: 'Di cư theo mùa',
    desc: 'Đầu mùa mới kéo theo sự thay đổi nhịp hoạt động của chim sẻ, bướm và cú mèo.',
    defaultDuration: 24,
    affectedSpecies: ['chim_se', 'buom_phan', 'cu_meo'],
    rewardSummary: '+4 điểm đa dạng sinh học tạm thời',
  },
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Deterministic zone lookup for a plot index (ready for P3 regional expansion). */
export function getPlotCoverageZone(
  plotIdx: number,
  config: LivingEcosystemConfig = DEFAULT_LIVING_CONFIG
): CoverageGroup {
  if (config.zoneAssignments.zone_a.includes(plotIdx)) return 'zone_a';
  if (config.zoneAssignments.zone_b.includes(plotIdx)) return 'zone_b';
  return 'all';
}

export function isPlotCovered(
  plotIdx: number,
  coverageGroup: CoverageGroup,
  config: LivingEcosystemConfig = DEFAULT_LIVING_CONFIG
): boolean {
  if (coverageGroup === 'all') return true;
  return getPlotCoverageZone(plotIdx, config) === coverageGroup;
}

export function getHabitatEffectiveCoverage(habitat: HabitatState): CoverageGroup {
  if (habitat.level >= 3) return 'all';
  return HABITAT_DEFS[habitat.habitatType].baseCoverageGroup;
}

export function getHabitatUpgradeCost(habitatType: HabitatKey, currentLevel: number): number {
  const def = HABITAT_DEFS[habitatType];
  if (currentLevel <= 0) return def.buildCostCoin;
  return Math.round(def.upgradeBaseCoin * Math.pow(1.42, currentLevel - 1));
}

export function computeHabitatAttraction(level: number, condition: number): number {
  if (level <= 0) return 0;
  return Math.round(clamp((28 + level * 14) * (0.55 + (clamp(condition, 0, 100) / 100) * 0.45), 0, 100));
}

// --- MODULE B: POLLINATION CLASSIFICATION & STAGES ---

const NON_POLLINATED_ARCHETYPES = new Set([
  'raumuong',
  'xalach',
  'carot',
  'khoaitay',
  'cucai',
  'hanh',
  'bapcai',
  'bamboo',
  'mushroom',
  'cactus',
  'herb',
  'crystal',
]);

/** Classifies whether a plant benefits from insect pollination for fruit set/yield. */
export function doesPlantNeedPollination(plantId: string): boolean {
  const def = PLANTS[plantId];
  if (!def) return false;
  const arch = def.variantOf || plantId;
  if (NON_POLLINATED_ARCHETYPES.has(arch)) return false;
  return true;
}

export function getFloweringStage(
  plantId: string,
  growth: number,
  days: number,
  pollinationIndex = 0
): FloweringStage {
  const ratio = days > 0 ? growth / days : 0;
  if (ratio >= 1) return 'harvest_ready';
  if (!doesPlantNeedPollination(plantId)) {
    return ratio >= 0.72 ? 'fruiting' : 'vegetative';
  }
  if (ratio < 0.3) return 'vegetative';
  if (ratio < 0.46) return 'budding';
  if (ratio < 0.64) return 'flowering';
  if (ratio < 0.78) return pollinationIndex >= 35 ? 'pollination' : 'flowering';
  return 'fruiting';
}

export const FLOWERING_STAGE_LABELS: Record<FloweringStage, string> = {
  vegetative: 'Sinh trưởng thân lá',
  budding: 'Kết nụ',
  flowering: 'Đang ra hoa',
  pollination: 'Đang thụ phấn',
  fruiting: 'Đậu quả / phát triển',
  harvest_ready: 'Sẵn sàng thu hoạch',
};

// --- MODULE A & E: DAY/NIGHT & WEATHER ACTIVITY ---

export interface HelperActivityStatus {
  factor: number; // 0..1 effective activity
  status: 'active' | 'reduced' | 'resting';
  reason: string;
  habitatBonusPct: number;
}

export function computeHelperActivity(
  helperKey: HelperKey,
  env: EnvironmentState,
  habitats: Record<HabitatKey, HabitatState>,
  avgSoilOM = 55
): HelperActivityStatus {
  const profile = HELPER_ECO_PROFILES[helperKey];
  const req = profile.environmentalRequirement;
  const habitat = habitats[profile.preferredHabitat];
  const habLevel = habitat?.level || 0;
  const habCond = habitat?.condition ?? 70;
  const habitatBonusPct = habLevel > 0 ? Math.round((habLevel * 6) * (0.6 + (habCond / 100) * 0.4)) : 0;

  let factor = 1;
  const reasons: string[] = [];

  // Day/Night cycle
  if (profile.activityPeriod === 'day' && env.isNight) {
    factor *= 0.18;
    reasons.push('Đang nghỉ ban đêm');
  } else if (profile.activityPeriod === 'night' && !env.isNight) {
    factor *= 0.2;
    reasons.push('Chờ màn đêm để tuần tra');
  }

  // Temperature window
  if (env.currentTemperature < req.minTempC) {
    const diff = req.minTempC - env.currentTemperature;
    factor *= clamp(1 - diff * 0.08, 0.2, 1);
    reasons.push(`Trời lạnh (${env.currentTemperature}°C)`);
  } else if (env.currentTemperature > req.maxTempC) {
    const diff = env.currentTemperature - req.maxTempC;
    factor *= clamp(1 - diff * 0.07, 0.35, 1);
    reasons.push(`Trời nóng (${env.currentTemperature}°C)`);
  }

  // Rainfall impact on flying insects / birds
  if (env.rainfall > req.maxRainfall) {
    factor *= env.isStorm ? 0.18 : 0.35;
    reasons.push('Mưa hạn chế di chuyển');
  }

  // Earthworm organic matter requirement
  if (typeof req.minOrganicMatter === 'number' && avgSoilOM < req.minOrganicMatter) {
    factor *= clamp(avgSoilOM / req.minOrganicMatter, 0.35, 1);
    reasons.push('Đất thiếu chất hữu cơ');
  }

  // Gentle habitat multiplier (capped)
  const habMult = 1 + Math.min(0.35, habitatBonusPct / 100);
  const finalFactor = round2(clamp(factor * habMult, 0.05, 1.25));

  const status: HelperActivityStatus['status'] =
    (profile.activityPeriod === 'day' && env.isNight) || (profile.activityPeriod === 'night' && !env.isNight)
      ? 'resting'
      : finalFactor < 0.65
        ? 'reduced'
        : 'active';

  const reason =
    reasons.length > 0
      ? reasons.join(' · ')
      : habLevel > 0
        ? `Hoạt động tốt (${HABITAT_DEFS[profile.preferredHabitat].shortName} cấp ${habLevel})`
        : 'Hoạt động bình thường';

  return { factor: finalFactor, status, reason, habitatBonusPct };
}

/** Evaluates grounded biological interactions between active helpers and garden plots/targets. */
export function evaluateBiologicalInteractions(
  state: GameState,
  env: EnvironmentState,
  living: LivingEcosystemState,
  plotIdx?: number
): HelperInteraction[] {
  const interactions: HelperInteraction[] = [];
  const soilKeys = Object.keys(state.eco?.plotSoils || {});
  const avgOM =
    soilKeys.length > 0
      ? soilKeys.reduce((acc, k) => acc + (state.eco?.plotSoils[k]?.organicMatter ?? 55), 0) / soilKeys.length
      : 55;

  for (const hk of HELPER_KEYS) {
    const owned = state.helpers?.[hk] || 0;
    if (owned <= 0) continue;
    const profile = HELPER_ECO_PROFILES[hk];
    const hab = living.habitats[profile.preferredHabitat];
    const coverage = hab && hab.level > 0 ? getHabitatEffectiveCoverage(hab) : profile.coverageGroup;
    if (typeof plotIdx === 'number' && !isPlotCovered(plotIdx, coverage)) continue;

    const activity = computeHelperActivity(hk, env, living.habitats, avgOM);
    const countFactor = Math.min(1, owned / Math.max(1, profile.populationLimit));
    const strength = round2(clamp(profile.interactionStrength * (0.55 + countFactor * 0.75) * activity.factor, 0, 1));

    if (profile.interactionTargets.plants) {
      interactions.push({
        helperId: hk,
        interactionType: 'pollination',
        targetType: 'plant',
        targetId: typeof plotIdx === 'number' ? `plot-${plotIdx}` : 'flowering-plots',
        interactionStrength: strength,
        coverageGroup: coverage,
        activityFactor: activity.factor,
        statusReason: activity.reason,
        lastInteractionTime: state.t,
      });
    }
    if (profile.interactionTargets.pests && profile.interactionTargets.pests.length > 0) {
      interactions.push({
        helperId: hk,
        interactionType: 'pest_control',
        targetType: 'pest',
        targetId: profile.interactionTargets.pests.join(','),
        interactionStrength: strength,
        coverageGroup: coverage,
        activityFactor: activity.factor,
        statusReason: activity.reason,
        lastInteractionTime: state.t,
      });
    }
    if (profile.interactionTargets.soil) {
      interactions.push({
        helperId: hk,
        interactionType: 'soil_improvement',
        targetType: 'soil',
        targetId: typeof plotIdx === 'number' ? `plot-${plotIdx}` : 'all-soils',
        interactionStrength: strength,
        coverageGroup: 'all',
        activityFactor: activity.factor,
        statusReason: activity.reason,
        lastInteractionTime: state.t,
      });
    }
    if (profile.interactionTargets.monitoring) {
      interactions.push({
        helperId: hk,
        interactionType: 'night_monitoring',
        targetType: 'garden',
        targetId: living.gardenId,
        interactionStrength: strength,
        coverageGroup: 'all',
        activityFactor: activity.factor,
        statusReason: activity.reason,
        lastInteractionTime: state.t,
      });
    }
  }
  return interactions;
}

// --- INITIALIZATION & MIGRATION ---

export function createInitialHabitats(): Record<HabitatKey, HabitatState> {
  const out = {} as Record<HabitatKey, HabitatState>;
  for (const hk of HABITAT_KEYS) {
    const def = HABITAT_DEFS[hk];
    out[hk] = {
      habitatId: hk,
      habitatType: hk,
      level: 0,
      condition: 80,
      attractionRating: 0,
      supportedSpecies: [...def.supportedSpecies],
      coverageGroup: def.baseCoverageGroup,
    };
  }
  return out;
}

export function createInitialPlotEco(plotIdx: number, plot: PlotState | null, t: number): PlotEcologicalState {
  const needs = plot ? doesPlantNeedPollination(plot.id) : false;
  const def = plot ? PLANTS[plot.id] : undefined;
  return {
    plotId: `plot-${plotIdx}`,
    pollination: {
      plotId: `plot-${plotIdx}`,
      needsPollination: needs,
      floweringStage: plot && def ? getFloweringStage(plot.id, plot.growth, def.days, 0) : 'vegetative',
      pollinationIndex: 0,
      pollinationActivity: 0,
      fruitSetModifier: 1,
      yieldBonusPct: 0,
      lastPollinationTime: t,
    },
    pestPressure: plot?.threat && THREAT_CATEGORIES[plot.threat.id] === 'pest' ? 55 : 10,
    diseasePressure: plot?.threat && THREAT_CATEGORIES[plot.threat.id] === 'disease' ? 55 : 8,
    ecologicalHealth: 82,
    lastUpdateTime: t,
  };
}

export function createInitialLivingState(plots: (PlotState | null)[], t: number): LivingEcosystemState {
  const plotMap: Record<string, PlotEcologicalState> = {};
  plots.forEach((p, idx) => {
    plotMap[String(idx)] = createInitialPlotEco(idx, p, t);
  });
  return {
    schemaVersion: LIVING_ECOSYSTEM_SCHEMA_VERSION,
    gardenId: 'main_garden',
    biodiversityScore: 32,
    ecosystemHealth: 82,
    pollinationIndex: 0,
    pestPressure: 10,
    diseasePressure: 8,
    lastSimulationTime: t,
    habitats: createInitialHabitats(),
    plots: plotMap,
    activeEvents: [],
    eventHistory: [],
    lastEventTriggeredAt: {},
    logs: [],
  };
}

/** Safe, non-destructive migration ensuring every existing save gets valid P2 living ecosystem data. */
export function ensureLivingEcosystemState(state: GameState): LivingEcosystemState {
  const raw = state.eco?.living;
  const base = createInitialLivingState(state.plots, state.t);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const habitats = createInitialHabitats();
  for (const hk of HABITAT_KEYS) {
    const hRaw = raw.habitats?.[hk];
    if (hRaw && typeof hRaw === 'object') {
      const level = clamp(Math.floor(Number(hRaw.level) || 0), 0, HABITAT_DEFS[hk].maxLevel);
      const condition = round1(clamp(typeof hRaw.condition === 'number' ? hRaw.condition : 80, 0, 100));
      const hState: HabitatState = {
        habitatId: hk,
        habitatType: hk,
        level,
        condition,
        attractionRating: computeHabitatAttraction(level, condition),
        supportedSpecies: [...HABITAT_DEFS[hk].supportedSpecies],
        coverageGroup: HABITAT_DEFS[hk].baseCoverageGroup,
      };
      hState.coverageGroup = getHabitatEffectiveCoverage(hState);
      habitats[hk] = hState;
    }
  }

  const plots: Record<string, PlotEcologicalState> = {};
  for (let i = 0; i < state.plots.length; i++) {
    const k = String(i);
    const p = state.plots[i];
    const pRaw = raw.plots?.[k];
    if (!pRaw || typeof pRaw !== 'object') {
      plots[k] = createInitialPlotEco(i, p, state.t);
      continue;
    }
    const needs = p ? doesPlantNeedPollination(p.id) : false;
    const def = p ? PLANTS[p.id] : undefined;
    const pollIdx = round1(clamp(Number(pRaw.pollination?.pollinationIndex) || 0, 0, 100));
    const poll: PollinationState = {
      plotId: `plot-${i}`,
      needsPollination: needs,
      floweringStage: p && def ? getFloweringStage(p.id, p.growth, def.days, pollIdx) : 'vegetative',
      pollinationIndex: pollIdx,
      pollinationActivity: round1(clamp(Number(pRaw.pollination?.pollinationActivity) || 0, 0, 100)),
      fruitSetModifier: round2(clamp(Number(pRaw.pollination?.fruitSetModifier) || 1, 1, 1.18)),
      yieldBonusPct: round1(clamp(Number(pRaw.pollination?.yieldBonusPct) || 0, 0, DEFAULT_LIVING_CONFIG.maxPollinationBonusPct)),
      lastPollinationTime: Number.isFinite(pRaw.pollination?.lastPollinationTime) ? pRaw.pollination.lastPollinationTime : state.t,
    };
    plots[k] = {
      plotId: `plot-${i}`,
      pollination: poll,
      pestPressure: round1(clamp(Number(pRaw.pestPressure) || 0, 0, 100)),
      diseasePressure: round1(clamp(Number(pRaw.diseasePressure) || 0, 0, 100)),
      ecologicalHealth: round1(clamp(typeof pRaw.ecologicalHealth === 'number' ? pRaw.ecologicalHealth : 80, 0, 100)),
      lastUpdateTime: Number.isFinite(pRaw.lastUpdateTime) ? pRaw.lastUpdateTime : state.t,
    };
  }

  return {
    schemaVersion: LIVING_ECOSYSTEM_SCHEMA_VERSION,
    gardenId: typeof raw.gardenId === 'string' && raw.gardenId ? raw.gardenId : 'main_garden',
    biodiversityScore: round1(clamp(Number(raw.biodiversityScore) || 32, 0, 100)),
    ecosystemHealth: round1(clamp(Number(raw.ecosystemHealth) || 80, 0, 100)),
    pollinationIndex: round1(clamp(Number(raw.pollinationIndex) || 0, 0, 100)),
    pestPressure: round1(clamp(Number(raw.pestPressure) || 0, 0, 100)),
    diseasePressure: round1(clamp(Number(raw.diseasePressure) || 0, 0, 100)),
    lastSimulationTime: Number.isFinite(raw.lastSimulationTime) ? raw.lastSimulationTime : state.t,
    habitats,
    plots,
    activeEvents: Array.isArray(raw.activeEvents) ? raw.activeEvents.slice(0, DEFAULT_LIVING_CONFIG.maxActiveEvents) : [],
    eventHistory: Array.isArray(raw.eventHistory) ? raw.eventHistory.slice(0, MAX_EVENT_HISTORY) : [],
    lastEventTriggeredAt: raw.lastEventTriggeredAt && typeof raw.lastEventTriggeredAt === 'object' ? { ...raw.lastEventTriggeredAt } : {},
    logs: Array.isArray(raw.logs) ? raw.logs.slice(0, MAX_LIVING_LOGS) : [],
  };
}

// --- MODULE B: STEP POLLINATION ---

export interface StepPollinationInput {
  plot: PlotState;
  prev: PollinationState;
  env: EnvironmentState;
  bees: number;
  butterflies: number;
  beeActivity: number;
  butterflyActivity: number;
  floweringPlotCount: number;
  pollinatorGardenLevel: number;
  envCompatScore: number;
  eventBloomBonus: number;
  hours: number;
  t: number;
}

export function stepPlotPollination(input: StepPollinationInput): PollinationState {
  const {
    plot,
    prev,
    env,
    bees,
    butterflies,
    beeActivity,
    butterflyActivity,
    floweringPlotCount,
    pollinatorGardenLevel,
    envCompatScore,
    eventBloomBonus,
    hours,
    t,
  } = input;

  const def = PLANTS[plot.id];
  if (!def) return prev;
  const needs = doesPlantNeedPollination(plot.id);
  const stage = getFloweringStage(plot.id, plot.growth, def.days, prev.pollinationIndex);

  if (!needs) {
    return {
      ...prev,
      needsPollination: false,
      floweringStage: stage,
      pollinationIndex: 0,
      pollinationActivity: 0,
      fruitSetModifier: 1,
      yieldBonusPct: 0,
      lastPollinationTime: t,
    };
  }

  const isReceptive = stage === 'budding' || stage === 'flowering' || stage === 'pollination';
  const weatherFactor = env.rainfall >= 3.5 ? 0.25 : env.isNight ? 0.15 : env.sunlight >= 50 ? 1.1 : 0.78;
  const flowerDensityBoost = Math.min(1.3, 0.85 + floweringPlotCount * 0.1);
  const habBoost = 1 + pollinatorGardenLevel * 0.08;
  const compatFactor = 0.7 + (clamp(envCompatScore, 0, 100) / 100) * 0.45;

  // Gentle passive pollination allowed when weather & flowering align (never mutates species or breeding!)
  const passiveRate = isReceptive ? 0.95 * weatherFactor * flowerDensityBoost : 0;
  const activePollRate = isReceptive
    ? (bees * 2.2 * beeActivity + butterflies * 1.65 * butterflyActivity) *
      flowerDensityBoost *
      habBoost *
      compatFactor *
      (1 + eventBloomBonus)
    : 0;

  const pollinationActivity = round1(clamp((passiveRate + activePollRate) * 7, 0, 100));
  const nextIndex = isReceptive
    ? round1(clamp(prev.pollinationIndex + (passiveRate + activePollRate) * hours, 0, 100))
    : stage === 'vegetative'
      ? round1(Math.max(0, prev.pollinationIndex - 0.5 * hours))
      : prev.pollinationIndex; // retain attained pollination through fruiting/harvest

  const fruitSetModifier = round2(clamp(1 + (nextIndex / 100) * 0.18, 1, 1.18));
  const yieldBonusPct = round1(
    clamp((nextIndex / 100) * DEFAULT_LIVING_CONFIG.maxPollinationBonusPct, 0, DEFAULT_LIVING_CONFIG.maxPollinationBonusPct)
  );

  return {
    plotId: prev.plotId,
    needsPollination: true,
    floweringStage: getFloweringStage(plot.id, plot.growth, def.days, nextIndex),
    pollinationIndex: nextIndex,
    pollinationActivity,
    fruitSetModifier,
    yieldBonusPct,
    lastPollinationTime: t,
  };
}

// --- MODULE C: PEST PRESSURE & DISEASE PRESSURE ---

export interface StepPressureInput {
  plot: PlotState;
  soil: PlotSoilState;
  env: EnvironmentState;
  prevPest: number;
  prevDisease: number;
  activePlotCount: number;
  helperCounts: Record<HelperKey, number>;
  helperActivities: Record<HelperKey, HelperActivityStatus>;
  habitats: Record<HabitatKey, HabitatState>;
  plotIdx: number;
  eventPestMult: number;
  eventRecoveryMult: number;
  inMigrationGrace: boolean;
  hours: number;
}

export function stepPlotPressures(input: StepPressureInput): {
  pestPressure: number;
  diseasePressure: number;
  ecologicalHealth: number;
} {
  const {
    plot,
    soil,
    env,
    prevPest,
    prevDisease,
    activePlotCount,
    helperCounts,
    helperActivities,
    habitats,
    plotIdx,
    eventPestMult,
    eventRecoveryMult,
    inMigrationGrace,
    hours,
  } = input;

  // 1. PEST PRESSURE (0..100) — insects only
  const densityFactor = 0.75 + Math.min(0.65, activePlotCount * 0.06);
  const weatherPestBoost = env.currentWeather === 'gat' ? 1.55 : env.currentWeather === 'nang' ? 1.15 : env.rainfall >= 3 ? 0.65 : 1;
  const healthVuln = 1.25 - (clamp(plot.health, 0, 5) / 5) * 0.4;
  const pestGainPerHour = 1.1 * densityFactor * weatherPestBoost * healthVuln * eventPestMult;

  const isCoveredFor = (hk: HelperKey) => {
    const hab = habitats[HELPER_ECO_PROFILES[hk].preferredHabitat];
    const cov = hab && hab.level > 0 ? getHabitatEffectiveCoverage(hab) : HELPER_ECO_PROFILES[hk].coverageGroup;
    return isPlotCovered(plotIdx, cov);
  };

  // Biological pest suppression (grounded targets, capped so pests never drop to permanent 0)
  let pestControl = 0;
  if (isCoveredFor('chim_se')) pestControl += helperCounts.chim_se * 0.8 * helperActivities.chim_se.factor;
  if (isCoveredFor('bo_rua')) pestControl += helperCounts.bo_rua * 0.95 * helperActivities.bo_rua.factor;
  if (isCoveredFor('ech_xanh')) {
    const dampBonus = soil.moisture >= 45 || habitats.pond_wetland.level > 0 ? 1.15 : 0.7;
    pestControl += helperCounts.ech_xanh * 0.75 * helperActivities.ech_xanh.factor * dampBonus;
  }
  if (isCoveredFor('cu_meo')) {
    // Owl contributes nocturnal monitoring & mild suppression
    pestControl += helperCounts.cu_meo * 0.45 * helperActivities.cu_meo.factor;
  }
  pestControl = Math.min(DEFAULT_LIVING_CONFIG.maxPestReductionPerHour, pestControl);

  // Active pest keeps pressure elevated
  const activePestBump = plot.threat && THREAT_CATEGORIES[plot.threat.id] === 'pest' ? 1.8 : 0;
  const recoveryBonus = prevPest < 35 && plot.health >= 4 ? 0.45 * eventRecoveryMult : 0;
  const nextPest = round1(
    clamp(prevPest + (pestGainPerHour + activePestBump - pestControl * eventRecoveryMult - recoveryBonus) * hours, 4, 100)
  );

  // 2. DISEASE PRESSURE (0..100) — SEPARATE mechanism driven by moisture, humidity, drainage, temp, fertility, health
  const wetRisk = soil.moisture > 88 ? (soil.moisture - 88) * 0.32 : 0;
  const humidRisk = env.humidity > 78 ? (env.humidity - 78) * 0.08 : 0;
  const poorDrainRisk = soil.drainageEfficiency < 58 ? (58 - soil.drainageEfficiency) * 0.055 : 0;
  const lowFertilityRisk = soil.fertility < 45 ? (45 - soil.fertility) * 0.04 : 0;
  const weakPlantRisk = plot.health < 3 ? (3 - plot.health) * 0.65 : 0;
  const coldStressRisk = env.currentTemperature < 14 ? 0.45 : 0;

  // Grounded natural mitigation (capped at maxDiseaseMitigationFactor — NEVER replaces cure!)
  const wormAeration = helperCounts.giun_dat * 0.045 * helperActivities.giun_dat.factor;
  const owlMonitoring = helperCounts.cu_meo * 0.06 * helperActivities.cu_meo.factor;
  const naturalMitigation = Math.min(DEFAULT_LIVING_CONFIG.maxDiseaseMitigationFactor, wormAeration + owlMonitoring);

  const graceDamp = inMigrationGrace && soil.moisture > 90 ? 0.25 : 1;
  const rawDiseaseGain =
    (0.32 + wetRisk + humidRisk + poorDrainRisk + lowFertilityRisk + weakPlantRisk + coldStressRisk) *
    graceDamp *
    (1 - naturalMitigation);

  // Recovery when dry/aerated/healthy
  const healthyRecovery =
    soil.moisture >= 32 && soil.moisture <= 82 && plot.health >= 3.5 && (!plot.threat || THREAT_CATEGORIES[plot.threat.id] !== 'disease')
      ? 1.15 * eventRecoveryMult
      : 0.25;
  const activeDiseaseBump = plot.threat && THREAT_CATEGORIES[plot.threat.id] === 'disease' ? 2.1 : 0;
  const nextDisease = round1(
    clamp(prevDisease + (rawDiseaseGain + activeDiseaseBump - healthyRecovery) * hours, 3, 100)
  );

  // Plot Ecological Health
  const ecoHealth = round1(
    clamp(
      100 - nextPest * 0.34 - nextDisease * 0.38 - (5 - clamp(plot.health, 0, 5)) * 6 + Math.min(10, soil.fertility * 0.1),
      10,
      100
    )
  );

  return { pestPressure: nextPest, diseasePressure: nextDisease, ecologicalHealth: ecoHealth };
}

// --- MODULE F: BIODIVERSITY INDEX ---

export function getBiodiversityClassification(score: number): {
  level: BiodiversityLevel;
  label: string;
  titleUnlocked: string;
} {
  if (score >= 80) return { level: 'high', label: 'Đa dạng cao', titleUnlocked: 'Bậc thầy Hệ sinh thái' };
  if (score >= 60) return { level: 'rich', label: 'Phong phú', titleUnlocked: 'Người giữ vườn xanh' };
  if (score >= 40) return { level: 'moderate', label: 'Trung bình', titleUnlocked: 'Người gieo cân bằng' };
  if (score >= 20) return { level: 'low', label: 'Thấp', titleUnlocked: 'Người mới khai phá' };
  return { level: 'poor', label: 'Nghèo nàn', titleUnlocked: 'Khởi đầu sinh thái' };
}

export function calculateBiodiversityReport(
  state: GameState,
  living: LivingEcosystemState,
  config: LivingEcosystemConfig = DEFAULT_LIVING_CONFIG
): BiodiversityReport {
  const activePlots = state.plots.filter((p): p is PlotState => Boolean(p && p.health > 0));
  const uniqueSpecies = new Set(activePlots.map((p) => p.id)).size;
  const plantDiversity = clamp((uniqueSpecies / Math.max(1, Math.min(8, state.plots.length))) * 100, 0, 100);

  const presentHelperTypes = HELPER_KEYS.filter((k) => (state.helpers?.[k] || 0) > 0).length;
  const totalHelperCount = HELPER_KEYS.reduce((s, k) => s + (state.helpers?.[k] || 0), 0);
  const helperDiversity = clamp((presentHelperTypes / HELPER_KEYS.length) * 78 + Math.min(22, totalHelperCount * 2.2), 0, 100);

  const builtHabitats = HABITAT_KEYS.filter((k) => (living.habitats[k]?.level || 0) > 0).length;
  const sumHabitatLevels = HABITAT_KEYS.reduce((s, k) => s + (living.habitats[k]?.level || 0), 0);
  const habitatDiversity = clamp((builtHabitats / HABITAT_KEYS.length) * 65 + Math.min(35, sumHabitatLevels * 3.5), 0, 100);

  const pollinatedPlots = activePlots
    .map((_, idx) => living.plots[String(idx)]?.pollination)
    .filter((p): p is PollinationState => Boolean(p && p.needsPollination));
  const pollinationActivity =
    pollinatedPlots.length > 0
      ? pollinatedPlots.reduce((s, p) => s + p.pollinationIndex, 0) / pollinatedPlots.length
      : (state.helpers?.ong_mat || 0) + (state.helpers?.buom_phan || 0) > 0
        ? 45
        : 20;

  // Balance penalizes gardens with high pest/disease pressure even if plant count is high
  const avgPest = living.pestPressure;
  const avgDisease = living.diseasePressure;
  const ecologicalBalance = clamp(100 - avgPest * 0.45 - avgDisease * 0.5, 5, 100);

  const soilKeys = Object.keys(state.eco?.plotSoils || {});
  const soilEcosystemHealth =
    soilKeys.length > 0
      ? soilKeys.reduce((acc, k) => {
          const s = state.eco?.plotSoils[k];
          if (!s) return acc + 50;
          return acc + s.fertility * 0.55 + s.organicMatter * 0.45;
        }, 0) / soilKeys.length
      : 55;

  const w = config.biodiversityWeights;
  let score =
    plantDiversity * w.plantDiversity +
    helperDiversity * w.helperDiversity +
    habitatDiversity * w.habitatDiversity +
    pollinationActivity * w.pollinationActivity +
    ecologicalBalance * w.ecologicalBalance +
    soilEcosystemHealth * w.soilEcosystemHealth;

  // Mild seasonal migration bonus
  if (living.activeEvents.some((e) => e.eventType === 'seasonal_migration' && e.eventStatus === 'active')) {
    score += 4;
  }

  const finalScore = Math.round(clamp(score, 0, 100));
  const { level, label, titleUnlocked } = getBiodiversityClassification(finalScore);

  return {
    score: finalScore,
    level,
    label,
    titleUnlocked,
    breakdown: {
      plantDiversity: Math.round(plantDiversity),
      helperDiversity: Math.round(helperDiversity),
      habitatDiversity: Math.round(habitatDiversity),
      pollinationActivity: Math.round(pollinationActivity),
      ecologicalBalance: Math.round(ecologicalBalance),
      soilEcosystemHealth: Math.round(soilEcosystemHealth),
    },
  };
}

// --- MODULE G: CONDITIONAL ECOLOGICAL EVENTS ---

export function evaluateEcologicalEvents(
  state: GameState,
  living: LivingEcosystemState,
  env: EnvironmentState,
  t: number,
  config: LivingEcosystemConfig = DEFAULT_LIVING_CONFIG
): { activeEvents: EcologicalEvent[]; eventHistory: EcologicalEvent[]; lastEventTriggeredAt: Record<string, number> } {
  const active: EcologicalEvent[] = [];
  const history: EcologicalEvent[] = [...living.eventHistory];
  const lastAt: Record<string, number> = { ...living.lastEventTriggeredAt };

  for (const ev of living.activeEvents) {
    if (t >= ev.startTime + ev.duration) {
      history.unshift({ ...ev, eventStatus: 'completed' });
    } else {
      active.push(ev);
    }
  }

  const canTrigger = (type: EcologicalEventType): boolean => {
    if (active.length >= config.maxActiveEvents) return false;
    if (active.some((e) => e.eventType === type)) return false;
    const prevT = lastAt[type];
    if (typeof prevT === 'number' && t - prevT < config.eventCooldownHours) return false;
    return true;
  };

  const pushEvent = (type: EcologicalEventType, affectedPlots: string[]) => {
    const meta = ECOLOGICAL_EVENT_META[type];
    const ev: EcologicalEvent = {
      eventId: `${type}-${Math.floor(t)}`,
      eventType: type,
      name: meta.name,
      desc: meta.desc,
      startTime: t,
      duration: meta.defaultDuration,
      affectedPlots,
      affectedSpecies: [...meta.affectedSpecies],
      eventStatus: 'active',
      rewardSummary: meta.rewardSummary,
    };
    active.push(ev);
    lastAt[type] = t;
  };

  const floweringIds: string[] = [];
  const stressedIds: string[] = [];
  state.plots.forEach((p, idx) => {
    if (!p || p.health <= 0) return;
    const eco = living.plots[String(idx)];
    if (!eco) return;
    if (eco.pollination.floweringStage === 'flowering' || eco.pollination.floweringStage === 'pollination') {
      floweringIds.push(`plot-${idx}`);
    }
    if (eco.pestPressure > 55 || eco.diseasePressure > 55) {
      stressedIds.push(`plot-${idx}`);
    }
  });

  // Deterministic pseudo-random check per 6h block so reloads never spam events
  const blockSeed = Math.imul(Math.floor(t / 6), 1103515245) >>> 16;
  const roll = (offset: number) => ((blockSeed + offset * 7919) % 100) / 100;

  // 1. Seasonal Migration on day 1 of a season
  if (canTrigger('seasonal_migration') && env.currentSeason.dayInSeason === 1) {
    pushEvent('seasonal_migration', state.plots.map((_, i) => `plot-${i}`));
  }

  // 2. Pollinator Bloom when >= 2 flowering plots and fair weather
  if (canTrigger('pollinator_bloom') && floweringIds.length >= 2 && env.rainfall < 2.5 && !env.isNight && roll(1) < 0.25) {
    pushEvent('pollinator_bloom', floweringIds);
  }

  // 3. Beneficial Wildlife Visit when at least 1 habitat is built
  const hasHabitat = HABITAT_KEYS.some((k) => living.habitats[k].level > 0);
  if (canTrigger('beneficial_visit') && hasHabitat && roll(2) < 0.14) {
    pushEvent('beneficial_visit', state.plots.map((_, i) => `plot-${i}`));
  }

  // 4. Pest Outbreak during heatwave or high pest pressure
  if (canTrigger('pest_outbreak') && (env.currentWeather === 'gat' || living.pestPressure >= 48) && stressedIds.length > 0 && roll(3) < 0.18) {
    pushEvent('pest_outbreak', stressedIds);
  }

  // 5. Ecosystem Recovery when previously stressed garden stabilizes
  if (
    canTrigger('ecosystem_recovery') &&
    living.pestPressure < 32 &&
    living.diseasePressure < 30 &&
    living.ecosystemHealth >= 78 &&
    history.some((e) => e.eventType === 'pest_outbreak') &&
    roll(4) < 0.22
  ) {
    pushEvent('ecosystem_recovery', state.plots.map((_, i) => `plot-${i}`));
  }

  return {
    activeEvents: active.slice(0, config.maxActiveEvents),
    eventHistory: history.slice(0, MAX_EVENT_HISTORY),
    lastEventTriggeredAt: lastAt,
  };
}

// --- UNIFIED BATCH STEP (called by engine.ts advanceTickWithReport) ---

export function stepLivingEcosystemBatch(
  prevState: GameState,
  plots: (PlotState | null)[],
  plotSoils: Record<string, PlotSoilState>,
  living: LivingEcosystemState,
  env: EnvironmentState,
  t: number,
  hours: number,
  inMigrationGrace: boolean,
  compatScoresByPlot: Record<string, number>
): { nextLiving: LivingEcosystemState; threatPoolsByPlot: Record<string, { pestChanceMult: number; diseaseChanceMult: number }> } {
  const helperCounts = prevState.helpers || ({} as Record<HelperKey, number>);
  const soilValues = Object.values(plotSoils);
  const avgOM =
    soilValues.length > 0 ? soilValues.reduce((s, v) => s + v.organicMatter, 0) / soilValues.length : 55;

  // Update habitat conditions gently based on climate
  const nextHabitats = { ...living.habitats };
  for (const hk of HABITAT_KEYS) {
    const h = nextHabitats[hk];
    if (h.level <= 0) continue;
    const climateStress = env.currentWeather === 'gat' || env.isStorm ? -0.35 : 0.25;
    const cond = round1(clamp(h.condition + climateStress * hours, 35, 100));
    const updated: HabitatState = {
      ...h,
      condition: cond,
      attractionRating: computeHabitatAttraction(h.level, cond),
      coverageGroup: getHabitatEffectiveCoverage(h),
    };
    nextHabitats[hk] = updated;
  }

  const helperActivities = {} as Record<HelperKey, HelperActivityStatus>;
  for (const hk of HELPER_KEYS) {
    helperActivities[hk] = computeHelperActivity(hk, env, nextHabitats, avgOM);
  }

  const activePlotCount = plots.filter((p) => p && p.health > 0).length;
  const floweringPlotCount = plots.filter((p, idx) => {
    if (!p || p.health <= 0) return false;
    const def = PLANTS[p.id];
    if (!def || !doesPlantNeedPollination(p.id)) return false;
    const st = getFloweringStage(p.id, p.growth, def.days, living.plots[String(idx)]?.pollination.pollinationIndex || 0);
    return st === 'budding' || st === 'flowering' || st === 'pollination';
  }).length;

  const eventBloomBonus = living.activeEvents.some((e) => e.eventType === 'pollinator_bloom') ? 0.18 : 0;
  const eventPestMult = living.activeEvents.some((e) => e.eventType === 'pest_outbreak') ? 1.45 : 1;
  const eventRecoveryMult =
    (living.activeEvents.some((e) => e.eventType === 'ecosystem_recovery') ? 1.35 : 1) *
    (living.activeEvents.some((e) => e.eventType === 'beneficial_visit') ? 1.15 : 1);

  const nextPlots: Record<string, PlotEcologicalState> = {};
  const threatPoolsByPlot: Record<string, { pestChanceMult: number; diseaseChanceMult: number }> = {};
  const newLogs: EcologicalSimulationLog[] = [];

  let sumPoll = 0;
  let pollCount = 0;
  let sumPest = 0;
  let sumDisease = 0;
  let sumEcoHealth = 0;
  let liveCount = 0;

  for (let i = 0; i < plots.length; i++) {
    const key = String(i);
    const p = plots[i];
    const soil = plotSoils[key] || getPlotSoil({ ...prevState, plots, t }, i);
    const prevPlotEco = living.plots[key] || createInitialPlotEco(i, p, t);

    if (!p || p.health <= 0) {
      nextPlots[key] = {
        ...prevPlotEco,
        pollination: {
          ...prevPlotEco.pollination,
          needsPollination: false,
          floweringStage: 'vegetative',
          pollinationActivity: 0,
        },
        pestPressure: round1(Math.max(0, prevPlotEco.pestPressure - 1.2 * hours)),
        diseasePressure: round1(Math.max(0, prevPlotEco.diseasePressure - 1.0 * hours)),
        ecologicalHealth: round1(Math.min(100, prevPlotEco.ecologicalHealth + 0.5 * hours)),
        lastUpdateTime: t,
      };
      threatPoolsByPlot[key] = { pestChanceMult: 0, diseaseChanceMult: 0 };
      continue;
    }

    const polCov =
      nextHabitats.pollinator_garden.level > 0
        ? getHabitatEffectiveCoverage(nextHabitats.pollinator_garden)
        : 'zone_a';
    const polGardLvl = isPlotCovered(i, polCov) ? nextHabitats.pollinator_garden.level : 0;

    const nextPoll = stepPlotPollination({
      plot: p,
      prev: prevPlotEco.pollination,
      env,
      bees: helperCounts.ong_mat || 0,
      butterflies: helperCounts.buom_phan || 0,
      beeActivity: helperActivities.ong_mat.factor,
      butterflyActivity: helperActivities.buom_phan.factor,
      floweringPlotCount,
      pollinatorGardenLevel: polGardLvl,
      envCompatScore: compatScoresByPlot[key] ?? 70,
      eventBloomBonus,
      hours,
      t,
    });

    const nextPress = stepPlotPressures({
      plot: p,
      soil,
      env,
      prevPest: prevPlotEco.pestPressure,
      prevDisease: prevPlotEco.diseasePressure,
      activePlotCount,
      helperCounts,
      helperActivities,
      habitats: nextHabitats,
      plotIdx: i,
      eventPestMult,
      eventRecoveryMult,
      inMigrationGrace,
      hours,
    });

    nextPlots[key] = {
      plotId: `plot-${i}`,
      pollination: nextPoll,
      pestPressure: nextPress.pestPressure,
      diseasePressure: nextPress.diseasePressure,
      ecologicalHealth: nextPress.ecologicalHealth,
      lastUpdateTime: t,
    };

    threatPoolsByPlot[key] = {
      pestChanceMult: clamp(0.4 + nextPress.pestPressure / 65, 0.35, 1.95),
      diseaseChanceMult: clamp(0.35 + nextPress.diseasePressure / 65, 0.3, 2.1),
    };

    if (nextPoll.needsPollination) {
      sumPoll += nextPoll.pollinationIndex;
      pollCount++;
    }
    sumPest += nextPress.pestPressure;
    sumDisease += nextPress.diseasePressure;
    sumEcoHealth += nextPress.ecologicalHealth;
    liveCount++;

    // Record meaningful ecological shifts (avoid spamming logs every tick)
    if (
      Math.abs(nextPoll.pollinationIndex - prevPlotEco.pollination.pollinationIndex) >= 12 ||
      Math.abs(nextPress.pestPressure - prevPlotEco.pestPressure) >= 12 ||
      Math.abs(nextPress.diseasePressure - prevPlotEco.diseasePressure) >= 12
    ) {
      newLogs.push({
        timestamp: t,
        plotId: key,
        interactionType:
          nextPoll.pollinationIndex - prevPlotEco.pollination.pollinationIndex >= 12 ? 'pollination' : 'pressure_shift',
        sourceEntity: env.isNight ? 'Đêm & Cú mèo' : env.weatherName,
        targetEntity: PLANTS[p.id]?.n || p.id,
        appliedEffect: `Thụ phấn ${Math.round(nextPoll.pollinationIndex)} · Sâu ${Math.round(nextPress.pestPressure)} · Bệnh ${Math.round(nextPress.diseasePressure)}`,
        previousState: {
          pollination: Math.round(prevPlotEco.pollination.pollinationIndex),
          pest: Math.round(prevPlotEco.pestPressure),
          disease: Math.round(prevPlotEco.diseasePressure),
        },
        updatedState: {
          pollination: Math.round(nextPoll.pollinationIndex),
          pest: Math.round(nextPress.pestPressure),
          disease: Math.round(nextPress.diseasePressure),
        },
      });
    }
  }

  const interimLiving: LivingEcosystemState = {
    ...living,
    lastSimulationTime: t,
    habitats: nextHabitats,
    plots: nextPlots,
    pollinationIndex: pollCount > 0 ? round1(sumPoll / pollCount) : living.pollinationIndex,
    pestPressure: liveCount > 0 ? round1(sumPest / liveCount) : 0,
    diseasePressure: liveCount > 0 ? round1(sumDisease / liveCount) : 0,
    ecosystemHealth: liveCount > 0 ? round1(sumEcoHealth / liveCount) : 85,
  };

  const evOut = evaluateEcologicalEvents({ ...prevState, plots }, interimLiving, env, t);
  const withEvents: LivingEcosystemState = {
    ...interimLiving,
    activeEvents: evOut.activeEvents,
    eventHistory: evOut.eventHistory,
    lastEventTriggeredAt: evOut.lastEventTriggeredAt,
    logs: [...newLogs, ...living.logs].slice(0, MAX_LIVING_LOGS),
  };

  const bio = calculateBiodiversityReport({ ...prevState, plots }, withEvents);
  withEvents.biodiversityScore = bio.score;

  return { nextLiving: withEvents, threatPoolsByPlot };
}

/** Upgrades/builds one of the 4 ecological habitats using existing coin currency. */
export function buildOrUpgradeHabitat(
  living: LivingEcosystemState,
  habitatKey: HabitatKey
): { nextLiving: LivingEcosystemState; newLevel: number } {
  const current = living.habitats[habitatKey];
  const def = HABITAT_DEFS[habitatKey];
  const nextLevel = Math.min(def.maxLevel, (current?.level || 0) + 1);
  const nextState: HabitatState = {
    habitatId: habitatKey,
    habitatType: habitatKey,
    level: nextLevel,
    condition: Math.min(100, Math.max(85, (current?.condition || 80) + 10)),
    attractionRating: computeHabitatAttraction(nextLevel, 90),
    supportedSpecies: [...def.supportedSpecies],
    coverageGroup: getHabitatEffectiveCoverage({ ...current, level: nextLevel }),
  };
  return {
    nextLiving: {
      ...living,
      habitats: {
        ...living.habitats,
        [habitatKey]: nextState,
      },
    },
    newLevel: nextLevel,
  };
}

/** Helper to read ecological counter effectiveness for a specific threat (grounded, no fake magic cures). */
export function getGroundedThreatCounters(threatId: ThreatKey): HelperKey[] {
  const cat = THREAT_CATEGORIES[threatId];
  if (cat === 'pest') {
    return HELPER_KEYS.filter((hk) => HELPER_ECO_PROFILES[hk].interactionTargets.pests?.includes(threatId));
  }
  // Fungal/environmental diseases only receive limited monitoring/soil aeration support, never full direct cure
  if (threatId === 'thoi_re') return ['giun_dat'];
  if (threatId === 'nam_moc' || threatId === 'dao_on') return ['cu_meo'];
  return [];
}

/** Public summary helper for UI views. */
export function getLivingSummary(state: GameState): {
  living: LivingEcosystemState;
  bio: BiodiversityReport;
  env: EnvironmentState;
  totalHelpers: number;
  activeHabitats: number;
} {
  const env = getEnvironmentState(state.t);
  const living = ensureLivingEcosystemState(state);
  const bio = calculateBiodiversityReport(state, living);
  const totalHelpers = HELPER_KEYS.reduce((s, k) => s + (state.helpers?.[k] || 0), 0);
  const activeHabitats = HABITAT_KEYS.filter((k) => (living.habitats[k]?.level || 0) > 0).length;
  return { living, bio, env, totalHelpers, activeHabitats };
}

/** Grounded threat label helper for UI. */
export function getThreatCategoryLabel(threatId: ThreatKey): string {
  return THREAT_CATEGORIES[threatId] === 'pest' ? 'Sâu hại (Pest)' : 'Dịch bệnh (Disease)';
}

export function getThreatCounterDescription(threatId: ThreatKey): string {
  const counters = getGroundedThreatCounters(threatId);
  if (counters.length === 0) return 'Cần xử lý trực tiếp khi bùng phát.';
  const names = counters.map((hk) => HELPERS[hk].name).join(', ');
  return THREAT_CATEGORIES[threatId] === 'pest'
    ? `Thiên địch kiểm soát: ${names}`
    : `Hỗ trợ giảm nhẹ nguy cơ: ${names} (vẫn cần chữa bệnh ${THREATS[threatId].name} khi mắc)`;
}
