import { PLANTS } from './data.ts';
import {
  DEFAULT_ECOSYSTEM_CONFIG,
  SOIL_TYPES,
  createPlotSoilState,
  ensureEcosystemState,
  getEnvironmentState,
} from './ecosystem.ts';
import {
  HABITAT_KEYS,
  buildOrUpgradeHabitat,
  createInitialLivingState,
  ensureLivingEcosystemState,
} from './livingEcosystem.ts';
import type {
  EnvironmentState,
  GameState,
  HabitatKey,
  PlotSoilState,
  RegionDefinition,
  RegionKey,
  RegionMissionDef,
  RegionMissionProgress,
  RegionState,
  RegionStatus,
  RegionalDiscoveryRecord,
  RegionalGardenState,
  WorldState,
} from './types';

export const WORLD_SCHEMA_VERSION = 1;
export const HOME_REGION_ID: RegionKey = 'dong_bang_phu_sa';
export const MAX_REGION_JOURNAL = 18;
export const MASTERY_XP_PER_LEVEL = [0, 80, 200, 380, 620]; // levels 1..5

export const REGION_ORDER: RegionKey[] = [
  'dong_bang_phu_sa',
  'rung_nhiet_doi',
  'cao_nguyen_suong_mu',
  'dam_lay_ho_nuoc',
  'thung_lung_kho_han',
];

export const REGION_DEFS: Record<RegionKey, RegionDefinition> = {
  dong_bang_phu_sa: {
    regionId: 'dong_bang_phu_sa',
    regionName: 'Đồng bằng phù sa',
    shortName: 'Đồng bằng',
    classification: 'Vùng nông nghiệp ôn hòa',
    description: 'Khu vườn khởi đầu giàu phù sa, khí hậu cân bằng quanh năm, thích hợp trồng đa dạng rau, hoa và cây ăn quả.',
    themeColor: '#3f7d2e',
    accentBg: 'from-emerald-100 to-lime-50',
    mapPos: { x: 48, y: 56 },
    defaultSoil: 'loam',
    soilDistribution: ['alluvial', 'loam', 'humus'],
    supportedHabitats: ['pollinator_garden', 'soil_habitat', 'pond_wetland', 'wildlife_shelter'],
    preferredHelpers: ['ong_mat', 'buom_phan', 'giun_dat', 'chim_se', 'bo_rua'],
    nativePlantTags: ['raumuong', 'cachua', 'xalach', 'bap', 'hanh', 'dauque', 'dualeo', 'huongduong'],
    climateProfile: {
      baseTempOffset: 0,
      diurnalSwingMult: 1,
      humidityOffset: 0,
      sunlightOffset: 0,
      rainfallMult: 1,
      windMult: 1,
      fogChance: 0.05,
      waterAvailability: 'abundant',
      seasonalModifiers: {
        spring: { tempOffset: 0, rainfallMult: 1, growthBias: 1.04 },
        summer: { tempOffset: 1, rainfallMult: 1, growthBias: 1.02 },
        autumn: { tempOffset: 0, rainfallMult: 0.95, growthBias: 1.04 },
        winter: { tempOffset: -1, rainfallMult: 0.85, growthBias: 0.96 },
      },
    },
    unlockRequirements: { coinCost: 0 },
    defaultPlots: 3,
    maxPlots: 12,
    plotExpandBaseCost: 50,
    isHomeRegion: true,
  },
  rung_nhiet_doi: {
    regionId: 'rung_nhiet_doi',
    regionName: 'Rừng nhiệt đới',
    shortName: 'Rừng mưa',
    classification: 'Hệ sinh thái rừng mưa nhiệt đới',
    description: 'Nhiệt độ ấm, độ ẩm cao và mưa dày. Lý tưởng cho cây nhiệt đới, ong bướm thụ phấn nhưng cần kiểm soát nấm bệnh kỹ.',
    themeColor: '#047857',
    accentBg: 'from-emerald-200 to-teal-100',
    mapPos: { x: 76, y: 34 },
    defaultSoil: 'humus',
    soilDistribution: ['humus', 'alluvial', 'clay'],
    supportedHabitats: ['pollinator_garden', 'soil_habitat', 'wildlife_shelter'],
    preferredHelpers: ['ong_mat', 'buom_phan', 'giun_dat', 'chim_se'],
    nativePlantTags: ['chuoi', 'lan', 'mushroom', 'tree', 'palm', 'ot', 'duahau', 'catim'],
    climateProfile: {
      baseTempOffset: 3.5,
      diurnalSwingMult: 0.72,
      humidityOffset: 16,
      sunlightOffset: -8,
      rainfallMult: 1.55,
      windMult: 0.75,
      fogChance: 0.14,
      waterAvailability: 'abundant',
      seasonalModifiers: {
        spring: { tempOffset: 1, rainfallMult: 1.2, growthBias: 1.06 },
        summer: { tempOffset: 2, rainfallMult: 1.45, growthBias: 1.05 },
        autumn: { tempOffset: 0.5, rainfallMult: 1.25, growthBias: 1.02 },
        winter: { tempOffset: 2.5, rainfallMult: 0.9, growthBias: 0.98 },
      },
    },
    unlockRequirements: {
      collectedPlants: 6,
      totalHarvest: 3,
      coinCost: 120,
    },
    defaultPlots: 2,
    maxPlots: 6,
    plotExpandBaseCost: 95,
  },
  cao_nguyen_suong_mu: {
    regionId: 'cao_nguyen_suong_mu',
    regionName: 'Cao nguyên sương mù',
    shortName: 'Cao nguyên',
    classification: 'Hệ sinh thái cao nguyên mát mẻ',
    description: 'Khí hậu mát, chênh lệch ngày đêm rõ và thường có sương mù buổi sớm. Sương mù đổi ánh sáng & ẩm khí nhưng không tự làm ướt đất.',
    themeColor: '#4338ca',
    accentBg: 'from-indigo-100 to-sky-50',
    mapPos: { x: 24, y: 28 },
    defaultSoil: 'humus',
    soilDistribution: ['humus', 'loam', 'sandy'],
    supportedHabitats: ['pollinator_garden', 'wildlife_shelter', 'soil_habitat'],
    preferredHelpers: ['buom_phan', 'cu_meo', 'chim_se', 'bo_rua'],
    nativePlantTags: ['dautay', 'hoahong', 'tulip', 'cuc', 'bonsai', 'berry', 'bell', 'crystal', 'bapcai', 'khoaitay'],
    climateProfile: {
      baseTempOffset: -5.5,
      diurnalSwingMult: 1.4,
      humidityOffset: 10,
      sunlightOffset: -12,
      rainfallMult: 0.9,
      windMult: 1.25,
      fogChance: 0.34, // Fog changes light & air humidity without adding rainfall!
      waterAvailability: 'normal',
      seasonalModifiers: {
        spring: { tempOffset: -1, rainfallMult: 0.9, growthBias: 1.05 },
        summer: { tempOffset: -2, rainfallMult: 1.05, growthBias: 1.06 },
        autumn: { tempOffset: -1.5, rainfallMult: 0.85, growthBias: 1.03 },
        winter: { tempOffset: -3, rainfallMult: 0.75, growthBias: 0.92 },
      },
    },
    unlockRequirements: {
      collectedPlants: 10,
      totalHarvest: 8,
      coinCost: 160,
    },
    defaultPlots: 2,
    maxPlots: 6,
    plotExpandBaseCost: 110,
  },
  dam_lay_ho_nuoc: {
    regionId: 'dam_lay_ho_nuoc',
    regionName: 'Đầm lầy & Hồ nước',
    shortName: 'Đầm lầy',
    classification: 'Hệ sinh thái đất ngập nước',
    description: 'Giàu nước và sinh cảnh thủy sinh. Phân biệt rõ đất ẩm với úng rễ — rất thích hợp cho sen, rau muống và ếch xanh.',
    themeColor: '#0284c7',
    accentBg: 'from-sky-200 to-cyan-50',
    mapPos: { x: 74, y: 74 },
    defaultSoil: 'clay',
    soilDistribution: ['clay', 'alluvial', 'humus'],
    supportedHabitats: ['pond_wetland', 'soil_habitat', 'wildlife_shelter'],
    preferredHelpers: ['ech_xanh', 'giun_dat', 'cu_meo'],
    nativePlantTags: ['lotus', 'raumuong', 'dualeo', 'chuoi', 'bamboo', 'mushroom'],
    climateProfile: {
      baseTempOffset: 0.5,
      diurnalSwingMult: 0.85,
      humidityOffset: 18,
      sunlightOffset: -4,
      rainfallMult: 1.25,
      windMult: 0.9,
      fogChance: 0.18,
      waterAvailability: 'abundant',
      seasonalModifiers: {
        spring: { tempOffset: 0, rainfallMult: 1.15, growthBias: 1.04 },
        summer: { tempOffset: 1.5, rainfallMult: 1.35, growthBias: 1.05 },
        autumn: { tempOffset: 0, rainfallMult: 1.1, growthBias: 1.02 },
        winter: { tempOffset: -1.5, rainfallMult: 0.9, growthBias: 0.95 },
      },
    },
    unlockRequirements: {
      collectedPlants: 12,
      biodiversityScore: 45,
      coinCost: 200,
    },
    defaultPlots: 2,
    maxPlots: 6,
    plotExpandBaseCost: 125,
    waterloggedWarningNote: 'Chỉ cây thủy sinh/ưa nước chịu được độ ẩm > 88%. Cây thường vẫn cần thoát nước tốt để tránh thối rễ.',
  },
  thung_lung_kho_han: {
    regionId: 'thung_lung_kho_han',
    regionName: 'Thung lũng khô hạn',
    shortName: 'Thung lũng',
    classification: 'Hệ sinh thái khô hạn & bán khô hạn',
    description: 'Ít mưa, đất cát thoát nước nhanh và nắng ấm ban ngày. Nơi tối ưu cây chịu hạn, phân hữu cơ giữ ẩm và gen chịu khô.',
    themeColor: '#b45309',
    accentBg: 'from-amber-200 to-orange-50',
    mapPos: { x: 24, y: 74 },
    defaultSoil: 'sandy',
    soilDistribution: ['sandy', 'loam'],
    supportedHabitats: ['wildlife_shelter', 'soil_habitat'],
    preferredHelpers: ['bo_rua', 'cu_meo', 'chim_se'],
    nativePlantTags: ['cactus', 'spike', 'dua', 'long', 'ot', 'duahau', 'carot', 'cuc', 'palm'],
    climateProfile: {
      baseTempOffset: 4.5,
      diurnalSwingMult: 1.45,
      humidityOffset: -18,
      sunlightOffset: 14,
      rainfallMult: 0.42,
      windMult: 1.2,
      fogChance: 0.02,
      waterAvailability: 'limited',
      seasonalModifiers: {
        spring: { tempOffset: 1, rainfallMult: 0.55, growthBias: 1.03 },
        summer: { tempOffset: 3, rainfallMult: 0.3, growthBias: 0.98 },
        autumn: { tempOffset: 1, rainfallMult: 0.45, growthBias: 1.02 },
        winter: { tempOffset: 0.5, rainfallMult: 0.5, growthBias: 1.01 },
      },
    },
    unlockRequirements: {
      collectedPlants: 14,
      totalWaterActions: 15,
      coinCost: 220,
    },
    defaultPlots: 2,
    maxPlots: 6,
    plotExpandBaseCost: 130,
  },
};

export const REGION_MISSIONS: Record<RegionKey, RegionMissionDef[]> = {
  dong_bang_phu_sa: [
    {
      missionId: 'db_harvest_3',
      regionId: 'dong_bang_phu_sa',
      title: 'Khởi đầu bội thu',
      desc: 'Thu hoạch 3 lượt cây tại Đồng bằng phù sa.',
      objective: 'harvest_count',
      target: 3,
      reward: { coin: 60, tk: 2, masteryXp: 60 },
    },
    {
      missionId: 'db_habitat_1',
      regionId: 'dong_bang_phu_sa',
      title: 'Xây dựng sinh cảnh đầu tiên',
      desc: 'Xây dựng ít nhất 1 sinh cảnh (Habitat) tại Đồng bằng.',
      objective: 'build_habitat',
      target: 1,
      reward: { coin: 80, essence: 10, masteryXp: 80 },
    },
    {
      missionId: 'db_bio_55',
      regionId: 'dong_bang_phu_sa',
      title: 'Đồng bằng cân bằng',
      desc: 'Đạt điểm Đa dạng sinh học từ 55 trở lên.',
      objective: 'reach_biodiversity',
      target: 55,
      reward: { coin: 120, universal: 1, masteryXp: 110 },
    },
  ],
  rung_nhiet_doi: [
    {
      missionId: 'r_adapted_3',
      regionId: 'rung_nhiet_doi',
      title: 'Ươm mầm nhiệt đới',
      desc: 'Thu hoạch 3 cây thích nghi tốt tại Rừng nhiệt đới.',
      objective: 'harvest_adapted',
      target: 3,
      reward: { coin: 95, tk: 2, masteryXp: 90 },
    },
    {
      missionId: 'r_habitat_1',
      regionId: 'rung_nhiet_doi',
      title: 'Tổ ong giữa rừng xanh',
      desc: 'Xây dựng ít nhất 1 sinh cảnh tại Rừng nhiệt đới.',
      objective: 'build_habitat',
      target: 1,
      reward: { coin: 110, essence: 14, masteryXp: 100 },
    },
    {
      missionId: 'r_bio_60',
      regionId: 'rung_nhiet_doi',
      title: 'Rừng mưa đa dạng',
      desc: 'Đạt điểm Đa dạng sinh học 60 tại Rừng nhiệt đới.',
      objective: 'reach_biodiversity',
      target: 60,
      reward: { coin: 150, universal: 1, masteryXp: 130 },
    },
  ],
  cao_nguyen_suong_mu: [
    {
      missionId: 'cn_adapted_2',
      regionId: 'cao_nguyen_suong_mu',
      title: 'Sắc hoa cao nguyên',
      desc: 'Thu hoạch 2 loài cây hợp khí hậu mát tại Cao nguyên.',
      objective: 'harvest_adapted',
      target: 2,
      reward: { coin: 100, tk: 2, masteryXp: 90 },
    },
    {
      missionId: 'cn_soil_1',
      regionId: 'cao_nguyen_suong_mu',
      title: 'Khảo sát đất giàu mùn',
      desc: 'Cải tạo hoặc chuyển loại đất cho 1 luống tại Cao nguyên.',
      objective: 'switch_soil',
      target: 1,
      reward: { coin: 90, essence: 12, masteryXp: 85 },
    },
    {
      missionId: 'cn_bio_60',
      regionId: 'cao_nguyen_suong_mu',
      title: 'Khu bảo tồn trên mây',
      desc: 'Đạt điểm Đa dạng sinh học 60 tại Cao nguyên.',
      objective: 'reach_biodiversity',
      target: 60,
      reward: { coin: 160, tk: 3, masteryXp: 135 },
    },
  ],
  dam_lay_ho_nuoc: [
    {
      missionId: 'dl_habitat_1',
      regionId: 'dam_lay_ho_nuoc',
      title: 'Sinh cảnh đầm nước',
      desc: 'Xây dựng Ao & đất ngập nước hoặc sinh cảnh phù hợp tại Đầm lầy.',
      objective: 'build_habitat',
      target: 1,
      reward: { coin: 120, essence: 15, masteryXp: 100 },
    },
    {
      missionId: 'dl_adapted_2',
      regionId: 'dam_lay_ho_nuoc',
      title: 'Mùa sen nở',
      desc: 'Thu hoạch 2 cây ưa ẩm / thủy sinh tại Đầm lầy.',
      objective: 'harvest_adapted',
      target: 2,
      reward: { coin: 115, tk: 2, masteryXp: 95 },
    },
    {
      missionId: 'dl_bio_65',
      regionId: 'dam_lay_ho_nuoc',
      title: 'Hồ nước trù phú',
      desc: 'Đạt điểm Đa dạng sinh học 65 tại Đầm lầy.',
      objective: 'reach_biodiversity',
      target: 65,
      reward: { coin: 175, universal: 1, masteryXp: 140 },
    },
  ],
  thung_lung_kho_han: [
    {
      missionId: 'tl_adapted_2',
      regionId: 'thung_lung_kho_han',
      title: 'Bền bỉ giữa nắng gió',
      desc: 'Thu hoạch 2 cây chịu hạn tại Thung lũng khô hạn.',
      objective: 'harvest_adapted',
      target: 2,
      reward: { coin: 125, tk: 2, masteryXp: 100 },
    },
    {
      missionId: 'tl_water_6',
      regionId: 'thung_lung_kho_han',
      title: 'Quản lý nước thông minh',
      desc: 'Tưới nước 6 lượt tại Thung lũng khô hạn.',
      objective: 'water_count',
      target: 6,
      reward: { coin: 110, essence: 15, masteryXp: 95 },
    },
    {
      missionId: 'tl_soil_1',
      regionId: 'thung_lung_kho_han',
      title: 'Cải tạo đất cát giữ ẩm',
      desc: 'Chuyển đổi hoặc cải tạo đất cho 1 luống tại Thung lũng.',
      objective: 'switch_soil',
      target: 1,
      reward: { coin: 140, universal: 1, masteryXp: 120 },
    },
  ],
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function getMasteryLevelFromXp(xp: number): number {
  let lvl = 1;
  for (let i = 1; i < MASTERY_XP_PER_LEVEL.length; i++) {
    if (xp >= MASTERY_XP_PER_LEVEL[i]) lvl = i + 1;
  }
  return lvl;
}

export function getRegionExpandPlotCost(regionId: RegionKey, currentPlots: number): number {
  const def = REGION_DEFS[regionId];
  const added = Math.max(0, currentPlots - def.defaultPlots);
  return Math.round(def.plotExpandBaseCost * Math.pow(1.38, added));
}

// --- MODULE C: REGIONAL CLIMATE ENGINE (extends P1 EcoSystem Engine) ---

/**
 * Computes deterministic local weather/climate for any region by combining
 * Global Season (P1) + Regional Climate Profile + deterministic local weather offset.
 * Fog alters sunlight & air humidity ONLY — it does NOT wet the soil like rainfall.
 */
export function getRegionalEnvironmentState(regionId: RegionKey, t: number): EnvironmentState {
  const def = REGION_DEFS[regionId] || REGION_DEFS[HOME_REGION_ID];
  const cp = def.climateProfile;
  const globalEnv = getEnvironmentState(t, DEFAULT_ECOSYSTEM_CONFIG);
  const seasonMod = cp.seasonalModifiers[globalEnv.currentSeason.id];

  // Deterministic regional fog roll per 6h block (never randomizes on reload)
  const regionSeed = regionId.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const block = Math.floor(t / 6);
  const hash = Math.abs(Math.imul(block ^ regionSeed, 2654435761) >>> 16) % 100;
  const hasRegionalFog = !globalEnv.isStorm && hash < cp.fogChance * 100;

  // Regional diurnal temperature shift
  const globalCenterTemp = DEFAULT_ECOSYSTEM_CONFIG.baseTemperatureC + DEFAULT_ECOSYSTEM_CONFIG.seasonParameters[globalEnv.currentSeason.id].tempOffset;
  const tempDeviation = globalEnv.currentTemperature - globalCenterTemp;
  const currentTemperature = round1(
    clamp(
      globalCenterTemp + cp.baseTempOffset + seasonMod.tempOffset + tempDeviation * cp.diurnalSwingMult,
      2,
      44
    )
  );

  const humidity = Math.round(clamp(globalEnv.humidity + cp.humidityOffset + (hasRegionalFog ? 14 : 0), 15, 100));
  const sunlight = Math.round(clamp(globalEnv.sunlight + cp.sunlightOffset - (hasRegionalFog ? 22 : 0), 0, 100));
  // Fog does NOT add soil rainfall!
  const rainfall = round1(Math.max(0, globalEnv.rainfall * cp.rainfallMult * seasonMod.rainfallMult));
  const windSpeed = round1(Math.max(1, globalEnv.windSpeed * cp.windMult));

  // Evaporation reacts to local temperature, sunlight, wind, and air humidity
  const tempFactor = Math.max(0.32, (currentTemperature - 3) / 22);
  const sunFactor = 0.42 + (sunlight / 100) * 0.9;
  const windFactor = 0.72 + Math.min(0.85, windSpeed / 28);
  const drynessFactor = 0.42 + ((100 - humidity) / 100) * 1.1;
  const rainSuppress = rainfall > 0 ? 0.25 : 1;
  const evaporation = Math.round(clamp(tempFactor * sunFactor * windFactor * drynessFactor * rainSuppress * 2.1, 0.1, 10) * 100) / 100;

  const weatherCondition =
    hasRegionalFog
      ? 'fog'
      : rainfall >= 4.5 && globalEnv.isStorm
        ? 'thunderstorm'
        : rainfall >= 3.2
          ? 'heavy_rain'
          : rainfall >= 1.2
            ? 'light_rain'
            : currentTemperature >= 34 && rainfall === 0
              ? 'heatwave'
              : currentTemperature <= 12
                ? 'cold_wave'
                : globalEnv.weatherCondition;

  const weatherName =
    hasRegionalFog
      ? 'Sương mù vùng cao'
      : weatherCondition === 'heatwave'
        ? 'Nắng nóng khô hạn'
        : weatherCondition === 'cold_wave'
          ? 'Gió lạnh vùng cao'
          : weatherCondition === 'heavy_rain'
            ? 'Mưa lớn địa phương'
            : globalEnv.weatherName;

  return {
    ...globalEnv,
    currentTemperature,
    humidity,
    sunlight,
    rainfall,
    windSpeed,
    evaporation,
    weatherCondition,
    weatherName,
  };
}

// --- PLANT REGIONAL SUITABILITY (uses existing 300 plants) ---

export function getPlantRegionalSuitability(
  plantId: string,
  regionId: RegionKey
): {
  isNative: boolean;
  isAquaticOrWetland: boolean;
  preferredRegion: RegionKey;
  suitabilityLabel: string;
} {
  const def = PLANTS[plantId];
  const arch = def?.variantOf || plantId;
  let preferredRegion: RegionKey = HOME_REGION_ID;
  for (const rid of REGION_ORDER) {
    if (REGION_DEFS[rid].nativePlantTags.includes(arch)) {
      preferredRegion = rid;
      break;
    }
  }
  const isNative = REGION_DEFS[regionId].nativePlantTags.includes(arch);
  const isAquaticOrWetland = arch === 'lotus' || arch === 'raumuong';
  const suitabilityLabel = isNative
    ? 'Bản địa (rất hợp)'
    : preferredRegion === regionId
      ? 'Ưa thích vùng này'
      : 'Có thể trồng (cần theo dõi)';
  return { isNative, isAquaticOrWetland, preferredRegion, suitabilityLabel };
}

// --- INITIALIZATION & MIGRATION ---

function createEmptyMissions(regionId: RegionKey): Record<string, RegionMissionProgress> {
  const out: Record<string, RegionMissionProgress> = {};
  for (const m of REGION_MISSIONS[regionId]) {
    out[m.missionId] = { missionId: m.missionId, progress: 0, completed: false, claimed: false };
  }
  return out;
}

export function createRegionalGarden(regionId: RegionKey, t: number): RegionalGardenState {
  const def = REGION_DEFS[regionId];
  const plots: (null)[] = Array.from({ length: def.defaultPlots }, () => null);
  const plotSoils: Record<string, PlotSoilState> = {};
  for (let i = 0; i < def.defaultPlots; i++) {
    const soilType = def.soilDistribution[i % def.soilDistribution.length] || def.defaultSoil;
    const initMoist = regionId === 'thung_lung_kho_han' ? 42 : regionId === 'dam_lay_ho_nuoc' ? 70 : 58;
    plotSoils[String(i)] = createPlotSoilState(i, soilType, initMoist, t);
  }
  const living = createInitialLivingState(plots, t);
  living.gardenId = `garden_${regionId}`;
  return {
    gardenId: `garden_${regionId}`,
    regionId,
    plots,
    autoWaterActive: {},
    plotSoils,
    living,
    lastSimulationTime: t,
  };
}

export function createInitialRegionState(regionId: RegionKey, t: number, unlocked: boolean): RegionState {
  return {
    regionId,
    unlocked,
    regionalMasteryXp: 0,
    regionalMasteryLevel: 1,
    adaptedHarvests: 0,
    totalRegionalHarvests: 0,
    habitatsBuiltCount: 0,
    maxBiodiversityReached: 0,
    lastVisitedAt: unlocked ? t : 0,
    lastSimulationTime: t,
    missions: createEmptyMissions(regionId),
    journal: unlocked
      ? [
          {
            id: `unlock-${regionId}`,
            regionId,
            timestamp: t,
            kind: 'unlock',
            title: `Bắt đầu tại ${REGION_DEFS[regionId].regionName}`,
            detail: REGION_DEFS[regionId].description,
          },
        ]
      : [],
    garden: unlocked && regionId !== HOME_REGION_ID ? createRegionalGarden(regionId, t) : undefined,
  };
}

export function createInitialWorldState(t: number): WorldState {
  const regions = {} as Record<RegionKey, RegionState>;
  for (const rid of REGION_ORDER) {
    regions[rid] = createInitialRegionState(rid, t, rid === HOME_REGION_ID);
  }
  return {
    schemaVersion: WORLD_SCHEMA_VERSION,
    activeRegionId: HOME_REGION_ID,
    regions,
  };
}

/** Non-destructive migration preserving Home Region (12 plots) and initializing P3 cleanly. */
export function ensureWorldState(state: GameState): WorldState {
  const raw = state.eco?.world;
  const base = createInitialWorldState(state.t);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const regions = {} as Record<RegionKey, RegionState>;
  for (const rid of REGION_ORDER) {
    const rRaw = raw.regions?.[rid];
    if (!rRaw || typeof rRaw !== 'object') {
      regions[rid] = createInitialRegionState(rid, state.t, rid === HOME_REGION_ID);
      continue;
    }
    const unlocked = rid === HOME_REGION_ID ? true : Boolean(rRaw.unlocked);
    const xp = Math.max(0, Math.floor(Number(rRaw.regionalMasteryXp) || 0));
    const missions = createEmptyMissions(rid);
    for (const m of REGION_MISSIONS[rid]) {
      const mRaw = rRaw.missions?.[m.missionId];
      if (mRaw && typeof mRaw === 'object') {
        const progress = Math.max(0, Math.floor(Number(mRaw.progress) || 0));
        missions[m.missionId] = {
          missionId: m.missionId,
          progress,
          completed: Boolean(mRaw.completed) || progress >= m.target,
          claimed: Boolean(mRaw.claimed),
        };
      }
    }
    regions[rid] = {
      regionId: rid,
      unlocked,
      regionalMasteryXp: xp,
      regionalMasteryLevel: getMasteryLevelFromXp(xp),
      adaptedHarvests: Math.max(0, Math.floor(Number(rRaw.adaptedHarvests) || 0)),
      totalRegionalHarvests: Math.max(0, Math.floor(Number(rRaw.totalRegionalHarvests) || 0)),
      habitatsBuiltCount: Math.max(0, Math.floor(Number(rRaw.habitatsBuiltCount) || 0)),
      maxBiodiversityReached: Math.max(0, Math.min(100, Math.round(Number(rRaw.maxBiodiversityReached) || 0))),
      lastVisitedAt: Number.isFinite(rRaw.lastVisitedAt) ? rRaw.lastVisitedAt : 0,
      lastSimulationTime: Number.isFinite(rRaw.lastSimulationTime) ? rRaw.lastSimulationTime : state.t,
      missions,
      journal: Array.isArray(rRaw.journal) ? rRaw.journal.slice(0, MAX_REGION_JOURNAL) : [],
      garden: rRaw.garden ? { ...rRaw.garden } : undefined,
    };
  }

  const activeRaw = raw.activeRegionId;
  const activeRegionId: RegionKey =
    activeRaw && REGION_ORDER.includes(activeRaw) && regions[activeRaw].unlocked ? activeRaw : HOME_REGION_ID;

  // Ensure any non-active unlocked region always has a valid garden snapshot
  for (const rid of REGION_ORDER) {
    if (regions[rid].unlocked && rid !== activeRegionId && !regions[rid].garden) {
      regions[rid].garden = createRegionalGarden(rid, state.t);
    }
  }

  return {
    schemaVersion: WORLD_SCHEMA_VERSION,
    activeRegionId,
    regions,
  };
}

// --- STATUS & UNLOCK EVALUATION ---

export function getRegionStatus(region: RegionState): RegionStatus {
  if (!region.unlocked) return 'locked';
  const allClaimed = Object.values(region.missions).every((m) => m.claimed);
  if (region.regionalMasteryLevel >= 5 || (allClaimed && region.regionalMasteryLevel >= 3)) {
    return 'fully_restored';
  }
  if (region.regionalMasteryXp > 0 || region.totalRegionalHarvests > 0 || region.habitatsBuiltCount > 0) {
    return 'developing';
  }
  return 'unlocked';
}

export interface UnlockCheckItem {
  label: string;
  current: number;
  target: number;
  met: boolean;
}

export function evaluateRegionUnlock(
  state: GameState,
  regionId: RegionKey
): { canUnlock: boolean; items: UnlockCheckItem[] } {
  const def = REGION_DEFS[regionId];
  const req = def.unlockRequirements;
  const items: UnlockCheckItem[] = [];

  if (req.collectedPlants) {
    const cur = Object.keys(state.lv || {}).length;
    items.push({ label: 'Loài cây đã sưu tầm', current: cur, target: req.collectedPlants, met: cur >= req.collectedPlants });
  }
  if (req.totalHarvest) {
    const cur = state.stats?.totalHarvest || 0;
    items.push({ label: 'Tổng lượt thu hoạch', current: cur, target: req.totalHarvest, met: cur >= req.totalHarvest });
  }
  if (req.biodiversityScore) {
    const cur = Math.round(state.eco?.living?.biodiversityScore || 0);
    items.push({ label: 'Đa dạng sinh học', current: cur, target: req.biodiversityScore, met: cur >= req.biodiversityScore });
  }
  if (req.totalWaterActions) {
    const cur = state.stats?.totalWater || 0;
    items.push({ label: 'Lượt tưới nước', current: cur, target: req.totalWaterActions, met: cur >= req.totalWaterActions });
  }
  if (req.coinCost > 0) {
    items.push({ label: 'Chi phí mở khóa (xu)', current: state.coin, target: req.coinCost, met: state.coin >= req.coinCost });
  }

  return { canUnlock: items.every((i) => i.met), items };
}

export function appendJournalRecord(
  region: RegionState,
  entry: Omit<RegionalDiscoveryRecord, 'id'>
): RegionState {
  const id = `${entry.kind}-${entry.regionId}-${entry.title}`;
  if (region.journal.some((r) => r.id === id)) return region;
  return {
    ...region,
    journal: [{ ...entry, id }, ...region.journal].slice(0, MAX_REGION_JOURNAL),
  };
}

/** Updates mission progress & mastery XP safely without granting duplicate rewards. */
export function recordRegionalProgress(
  world: WorldState,
  regionId: RegionKey,
  event: {
    harvested?: boolean;
    adapted?: boolean;
    habitatBuilt?: boolean;
    soilSwitched?: boolean;
    watered?: number;
    biodiversity?: number;
    t: number;
  }
): WorldState {
  const region = world.regions[regionId];
  if (!region || !region.unlocked) return world;

  let xpGain = 0;
  let next: RegionState = {
    ...region,
    missions: { ...region.missions },
  };

  if (event.harvested) {
    next.totalRegionalHarvests += 1;
    xpGain += 12;
  }
  if (event.adapted) {
    next.adaptedHarvests += 1;
    xpGain += 14;
    next = appendJournalRecord(next, {
      regionId,
      timestamp: event.t,
      kind: 'adapted_plant',
      title: `Thu hoạch cây bản địa tại ${REGION_DEFS[regionId].shortName}`,
      detail: 'Lần đầu thu hoạch thành công loài cây thích nghi tốt với điều kiện vùng.',
    });
  }
  if (event.habitatBuilt) {
    next.habitatsBuiltCount += 1;
    xpGain += 25;
    next = appendJournalRecord(next, {
      regionId,
      timestamp: event.t,
      kind: 'habitat',
      title: `Xây sinh cảnh tại ${REGION_DEFS[regionId].shortName}`,
      detail: 'Mở rộng môi trường sống tự nhiên cho các loài sinh vật hỗ trợ.',
    });
  }
  if (typeof event.biodiversity === 'number') {
    next.maxBiodiversityReached = Math.max(next.maxBiodiversityReached, Math.round(event.biodiversity));
    if (event.biodiversity >= 80) {
      next = appendJournalRecord(next, {
        regionId,
        timestamp: event.t,
        kind: 'biodiversity',
        title: `Đạt Đa dạng sinh học 80+`,
        detail: `Hệ sinh thái ${REGION_DEFS[regionId].regionName} đạt trạng thái đa dạng cao.`,
      });
    }
  }

  for (const m of REGION_MISSIONS[regionId]) {
    const cur = next.missions[m.missionId] || { missionId: m.missionId, progress: 0, completed: false, claimed: false };
    let prog = cur.progress;
    if (m.objective === 'harvest_count' && event.harvested) prog += 1;
    if (m.objective === 'harvest_adapted' && event.adapted) prog += 1;
    if (m.objective === 'build_habitat' && event.habitatBuilt) prog += 1;
    if (m.objective === 'switch_soil' && event.soilSwitched) prog += 1;
    if (m.objective === 'water_count' && event.watered) prog += event.watered;
    if (m.objective === 'reach_biodiversity' && typeof event.biodiversity === 'number') {
      prog = Math.max(prog, Math.round(event.biodiversity));
    }
    const completed = cur.completed || prog >= m.target;
    next.missions[m.missionId] = { ...cur, progress: Math.min(m.target, prog), completed };
  }

  next.regionalMasteryXp += xpGain;
  next.regionalMasteryLevel = getMasteryLevelFromXp(next.regionalMasteryXp);

  return {
    ...world,
    regions: {
      ...world.regions,
      [regionId]: next,
    },
  };
}

/** Losslessly switches active region by snapshotting the outgoing region and restoring the target region. */
export function switchActiveRegion(state: GameState, targetRegionId: RegionKey): GameState {
  const eco = ensureEcosystemState(state);
  const living = ensureLivingEcosystemState({ ...state, eco });
  const world = ensureWorldState({ ...state, eco: { ...eco, living } });
  const target = world.regions[targetRegionId];
  if (!target || !target.unlocked || targetRegionId === world.activeRegionId) {
    return state;
  }

  const currentId = world.activeRegionId;
  const outgoingGarden: RegionalGardenState = {
    gardenId: `garden_${currentId}`,
    regionId: currentId,
    plots: state.plots.map((p) => (p ? { ...p, threat: p.threat ? { ...p.threat } : null } : null)),
    autoWaterActive: { ...(state.autoWaterActive || {}) },
    plotSoils: Object.fromEntries(Object.entries(eco.plotSoils).map(([k, v]) => [k, { ...v }])),
    living: { ...living },
    lastSimulationTime: state.t,
  };

  const incomingGarden = target.garden || createRegionalGarden(targetRegionId, state.t);

  const nextWorld: WorldState = {
    ...world,
    activeRegionId: targetRegionId,
    regions: {
      ...world.regions,
      [currentId]: {
        ...world.regions[currentId],
        lastVisitedAt: state.t,
        lastSimulationTime: state.t,
        garden: outgoingGarden,
      },
      [targetRegionId]: {
        ...world.regions[targetRegionId],
        lastVisitedAt: state.t,
        lastSimulationTime: state.t,
        garden: undefined, // currently mounted live in state.plots / state.eco
      },
    },
  };

  return {
    ...state,
    plots: incomingGarden.plots.map((p) => (p ? { ...p, threat: p.threat ? { ...p.threat } : null } : null)),
    autoWaterActive: { ...(incomingGarden.autoWaterActive || {}) },
    eco: {
      ...eco,
      plotSoils: Object.fromEntries(Object.entries(incomingGarden.plotSoils).map(([k, v]) => [k, { ...v }])),
      living: incomingGarden.living,
      world: nextWorld,
    },
  };
}

/** Unlocks a region deterministically if all requirements are met (no RNG/gacha). */
export function unlockRegion(state: GameState, regionId: RegionKey): GameState | null {
  const eco = ensureEcosystemState(state);
  const living = ensureLivingEcosystemState({ ...state, eco });
  const world = ensureWorldState({ ...state, eco: { ...eco, living } });
  const region = world.regions[regionId];
  if (!region || region.unlocked) return null;
  const check = evaluateRegionUnlock(state, regionId);
  if (!check.canUnlock) return null;
  const cost = REGION_DEFS[regionId].unlockRequirements.coinCost;

  let nextRegion: RegionState = {
    ...region,
    unlocked: true,
    lastSimulationTime: state.t,
    garden: createRegionalGarden(regionId, state.t),
  };
  nextRegion = appendJournalRecord(nextRegion, {
    regionId,
    timestamp: state.t,
    kind: 'unlock',
    title: `Khám phá ${REGION_DEFS[regionId].regionName}`,
    detail: `Đã mở khóa vùng đất mới với ${REGION_DEFS[regionId].defaultPlots} luống khởi đầu.`,
  });

  return {
    ...state,
    coin: state.coin - cost,
    eco: {
      ...eco,
      living,
      world: {
        ...world,
        regions: {
          ...world.regions,
          [regionId]: nextRegion,
        },
      },
    },
  };
}

/** Returns soil/climate/habitat summary for World Map UI. */
export function getWorldOverview(state: GameState): Array<{
  def: RegionDefinition;
  region: RegionState;
  status: RegionStatus;
  env: EnvironmentState;
  plotCount: number;
  biodiversity: number;
  isActive: boolean;
}> {
  const eco = ensureEcosystemState(state);
  const living = ensureLivingEcosystemState({ ...state, eco });
  const world = ensureWorldState({ ...state, eco: { ...eco, living } });
  return REGION_ORDER.map((rid) => {
    const def = REGION_DEFS[rid];
    const region = world.regions[rid];
    const isActive = world.activeRegionId === rid;
    const plotCount = !region.unlocked
      ? 0
      : isActive
        ? state.plots.length
        : region.garden?.plots.length ?? def.defaultPlots;
    const biodiversity = !region.unlocked
      ? 0
      : isActive
        ? Math.round(living.biodiversityScore)
        : Math.round(region.garden?.living.biodiversityScore ?? 0);
    return {
      def,
      region,
      status: getRegionStatus(region),
      env: getRegionalEnvironmentState(rid, state.t),
      plotCount,
      biodiversity,
      isActive,
    };
  });
}

/** Re-exports habitat helper for convenience in tests/UI. */
export { HABITAT_KEYS, buildOrUpgradeHabitat, SOIL_TYPES };
export type { HabitatKey };
