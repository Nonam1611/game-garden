import { PLANTS, WEATHER_INFO } from './data.ts';
import type {
  CompatibilityReport,
  CompatibilityTier,
  EcoSystemState,
  EnvironmentConfig,
  EnvironmentSimulationLog,
  EnvironmentState,
  ExpandedWeatherKey,
  FertilizerKey,
  GameState,
  HelperKey,
  MaterialKey,
  PlantEnvironmentProfile,
  PlotSoilState,
  SeasonKey,
  SeasonState,
  SoilTypeDef,
  SoilTypeKey,
  WeatherKey,
} from './types';

export const ECOSYSTEM_SCHEMA_VERSION = 1;
export const MAX_SIMULATION_LOGS = 24;

export const SEASON_ORDER: SeasonKey[] = ['spring', 'summer', 'autumn', 'winter'];

export const DEFAULT_ECOSYSTEM_CONFIG: EnvironmentConfig = {
  seasonDurationDays: 7,
  seasonsPerYear: 4,
  baseTemperatureC: 24,
  baseHumidityPct: 65,
  baseSunlightPct: 68,
  autoWaterStartPct: 30,
  autoWaterStopPct: 90,
  waterlogThresholdPct: 92,
  waterlogMinHours: 6,
  maxCatchUpHours: 720,
  migrationGraceHours: 48,
  minEnvGrowthMult: 0.72,
  maxEnvGrowthMult: 1.32,
  soilDepletionPerDay: {
    n: 2.6,
    p: 2.1,
    k: 2.3,
    om: 0.85,
  },
  restingRecoveryPerDay: {
    n: 1.4,
    p: 1.1,
    k: 1.2,
    om: 0.9,
    fertility: 1.2,
  },
  seasonParameters: {
    spring: {
      name: 'Mùa Xuân',
      shortName: 'Xuân',
      tempOffset: -1,
      humidityOffset: 5,
      sunlightOffset: 0,
      rainfallMult: 1.05,
      windMult: 0.95,
      growthBias: 1.05,
      desc: 'Khí hậu ôn hòa, thuận lợi cho sinh trưởng và ra hoa.',
      accentColor: '#16a34a',
    },
    summer: {
      name: 'Mùa Hạ',
      shortName: 'Hạ',
      tempOffset: 7,
      humidityOffset: -8,
      sunlightOffset: 16,
      rainfallMult: 0.95,
      windMult: 1.15,
      growthBias: 1.02,
      desc: 'Nhiệt độ cao, tăng tốc độ bốc hơi và nhu cầu nước.',
      accentColor: '#d97706',
    },
    autumn: {
      name: 'Mùa Thu',
      shortName: 'Thu',
      tempOffset: 0,
      humidityOffset: -2,
      sunlightOffset: -4,
      rainfallMult: 0.9,
      windMult: 1.1,
      growthBias: 1.03,
      desc: 'Khí hậu tương đối ổn định, thuận lợi cho thu hoạch.',
      accentColor: '#c2410c',
    },
    winter: {
      name: 'Mùa Đông',
      shortName: 'Đông',
      tempOffset: -9,
      humidityOffset: 4,
      sunlightOffset: -18,
      rainfallMult: 0.8,
      windMult: 1.2,
      growthBias: 0.9,
      desc: 'Nhiệt độ thấp, một số cây ưa ấm giảm tốc độ sinh trưởng.',
      accentColor: '#0284c7',
    },
  },
};

export const SOIL_TYPE_KEYS: SoilTypeKey[] = ['alluvial', 'loam', 'sandy', 'clay', 'humus'];

export const SOIL_TYPES: Record<SoilTypeKey, SoilTypeDef> = {
  alluvial: {
    id: 'alluvial',
    name: 'Đất phù sa',
    shortName: 'Phù sa',
    waterRetention: 0.72,
    drainageRate: 0.65,
    nutrientRetention: 0.82,
    baseOrganicMatter: 68,
    baseFertility: 82,
    basePH: 6.6,
    baseN: 72,
    baseP: 68,
    baseK: 70,
    switchCostCoin: 45,
    color: '#7c5333',
    surfaceDry: '#b08968',
    surfaceMoist: '#6f4e37',
    surfaceWet: '#4a3222',
    desc: 'Giàu dinh dưỡng, độ màu mỡ cao và giữ khoáng tốt.',
  },
  loam: {
    id: 'loam',
    name: 'Đất thịt',
    shortName: 'Đất thịt',
    waterRetention: 0.68,
    drainageRate: 0.72,
    nutrientRetention: 0.74,
    baseOrganicMatter: 58,
    baseFertility: 72,
    basePH: 6.5,
    baseN: 62,
    baseP: 60,
    baseK: 62,
    switchCostCoin: 25,
    color: '#8b5e3c',
    surfaceDry: '#b8946e',
    surfaceMoist: '#734d30',
    surfaceWet: '#4c321d',
    desc: 'Cân bằng giữa giữ nước và thoát nước, hợp đa số loài cây.',
  },
  sandy: {
    id: 'sandy',
    name: 'Đất cát',
    shortName: 'Đất cát',
    waterRetention: 0.36,
    drainageRate: 0.94,
    nutrientRetention: 0.45,
    baseOrganicMatter: 32,
    baseFertility: 48,
    basePH: 6.8,
    baseN: 42,
    baseP: 46,
    baseK: 48,
    switchCostCoin: 30,
    color: '#c29b61',
    surfaceDry: '#dfc08d',
    surfaceMoist: '#b88e56',
    surfaceWet: '#8d6a3c',
    desc: 'Thoát nước rất nhanh, khó úng rễ nhưng giữ ẩm và phân kém.',
  },
  clay: {
    id: 'clay',
    name: 'Đất sét',
    shortName: 'Đất sét',
    waterRetention: 0.9,
    drainageRate: 0.34,
    nutrientRetention: 0.85,
    baseOrganicMatter: 54,
    baseFertility: 64,
    basePH: 6.1,
    baseN: 58,
    baseP: 55,
    baseK: 66,
    switchCostCoin: 35,
    color: '#8d4c3b',
    surfaceDry: '#bd8574',
    surfaceMoist: '#7e4334',
    surfaceWet: '#542a20',
    desc: 'Giữ nước và khoáng rất lâu nhưng thoát nước chậm, dễ úng rễ.',
  },
  humus: {
    id: 'humus',
    name: 'Đất mùn',
    shortName: 'Đất mùn',
    waterRetention: 0.8,
    drainageRate: 0.7,
    nutrientRetention: 0.88,
    baseOrganicMatter: 86,
    baseFertility: 86,
    basePH: 6.2,
    baseN: 74,
    baseP: 66,
    baseK: 68,
    switchCostCoin: 55,
    color: '#4e3b2e',
    surfaceDry: '#7b6351',
    surfaceMoist: '#463428',
    surfaceWet: '#2b1f18',
    desc: 'Giàu chất hữu cơ, giữ ẩm êm và hỗ trợ sinh trưởng vượt trội.',
  },
};

export const EXPANDED_WEATHER_NAMES: Record<ExpandedWeatherKey, string> = {
  sunny: 'Nắng đẹp',
  cloudy: 'Nhiều mây',
  light_rain: 'Mưa nhẹ',
  heavy_rain: 'Mưa lớn',
  thunderstorm: 'Giông bão',
  heatwave: 'Nắng nóng gay gắt',
  cold_wave: 'Đợt gió lạnh',
  fog: 'Sương mù',
};

const WEATHER_CLIMATE_BASE: Record<
  WeatherKey,
  {
    tempOffset: number;
    humidity: number;
    sunlight: number;
    rainfall: number;
    windSpeed: number;
    evapFactor: number;
    expanded: ExpandedWeatherKey;
  }
> = {
  nang: { tempOffset: 4, humidity: 54, sunlight: 90, rainfall: 0, windSpeed: 9, evapFactor: 1.05, expanded: 'sunny' },
  nang_nhe: { tempOffset: 1.5, humidity: 62, sunlight: 74, rainfall: 0, windSpeed: 8, evapFactor: 0.82, expanded: 'sunny' },
  may: { tempOffset: -1, humidity: 70, sunlight: 46, rainfall: 0, windSpeed: 10, evapFactor: 0.65, expanded: 'cloudy' },
  gio_mat: { tempOffset: -1.5, humidity: 60, sunlight: 66, rainfall: 0, windSpeed: 18, evapFactor: 0.9, expanded: 'cloudy' },
  suong_mu: { tempOffset: -3.5, humidity: 90, sunlight: 32, rainfall: 1.2, windSpeed: 5, evapFactor: 0.35, expanded: 'fog' },
  mua_nhe: { tempOffset: -2.5, humidity: 85, sunlight: 35, rainfall: 2.6, windSpeed: 11, evapFactor: 0.25, expanded: 'light_rain' },
  mua: { tempOffset: -4.5, humidity: 93, sunlight: 22, rainfall: 5.2, windSpeed: 16, evapFactor: 0.15, expanded: 'heavy_rain' },
  gat: { tempOffset: 8.5, humidity: 38, sunlight: 98, rainfall: 0, windSpeed: 14, evapFactor: 1.6, expanded: 'heatwave' },
};

const WEATHER_KEYS_CYCLE: WeatherKey[] = [
  'nang',
  'nang_nhe',
  'may',
  'gio_mat',
  'suong_mu',
  'mua_nhe',
  'mua',
  'gat',
  'nang_nhe',
  'gio_mat',
];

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

/** Deterministic weather key from game clock (shared single source of truth). */
export function resolveWeatherAt(t: number): WeatherKey {
  const idx = (Math.imul(Math.floor(t / 6), 2654435761) >>> 13) % WEATHER_KEYS_CYCLE.length;
  return WEATHER_KEYS_CYCLE[idx];
}

// --- MODULE A: SEASON & CLIMATE SYSTEM ---

export function getSeasonAt(t: number, config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG): SeasonState {
  const safeT = Number.isFinite(t) ? t : 0;
  const totalDays = Math.floor(safeT / 24);
  const yearLength = config.seasonDurationDays * config.seasonsPerYear;
  const dayInYear = (((totalDays % yearLength) + yearLength) % yearLength) + 1; // 1..28
  const seasonIdx = Math.min(
    SEASON_ORDER.length - 1,
    Math.floor((dayInYear - 1) / config.seasonDurationDays)
  );
  const id = SEASON_ORDER[seasonIdx];
  const params = config.seasonParameters[id];
  const dayInSeason = ((dayInYear - 1) % config.seasonDurationDays) + 1; // 1..7
  const hourInDay = ((safeT % 24) + 24) % 24;
  const nextSeasonDayBoundary = (seasonIdx + 1) * config.seasonDurationDays;
  const daysUntilNextSeason = Math.max(1, config.seasonDurationDays - dayInSeason + 1);
  const hoursUntilNextSeason = Math.max(
    0,
    Math.round((nextSeasonDayBoundary - (dayInYear - 1)) * 24 - hourInDay)
  );
  const yearNumber = Math.floor(totalDays / yearLength) + 1;

  return {
    id,
    name: params.name,
    shortName: params.shortName,
    yearNumber,
    dayInYear,
    dayInSeason,
    daysUntilNextSeason,
    hoursUntilNextSeason,
    summary: params.desc,
    accentColor: params.accentColor,
  };
}

export function getEnvironmentState(
  t: number,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): EnvironmentState {
  const safeT = Number.isFinite(t) ? t : 0;
  const season = getSeasonAt(safeT, config);
  const sParams = config.seasonParameters[season.id];
  const weather = resolveWeatherAt(safeT);
  const wBase = WEATHER_CLIMATE_BASE[weather];
  const hour = ((safeT % 24) + 24) % 24;
  const isNight = hour < 6 || hour >= 18;
  const day = Math.floor(safeT / 24);
  const isFullMoon = isNight && ((day % 4) + 4) % 4 === 0;
  const isStorm = weather === 'mua' && Math.floor(safeT / 6) % 2 === 1;

  // Deterministic diurnal temperature curve (coolest ~4:00, warmest ~14:00)
  const diurnal = Math.sin(((hour - 8) / 24) * Math.PI * 2) * 3.5;
  const currentTemperature = round1(
    clamp(config.baseTemperatureC + sParams.tempOffset + wBase.tempOffset + diurnal, 4, 43)
  );

  // Determine expanded weather label
  let weatherCondition: ExpandedWeatherKey = wBase.expanded;
  if (isStorm) {
    weatherCondition = 'thunderstorm';
  } else if (season.id === 'winter' && currentTemperature <= 13 && (weather === 'gio_mat' || weather === 'suong_mu' || weather === 'may')) {
    weatherCondition = 'cold_wave';
  } else if (season.id === 'summer' && weather === 'gat') {
    weatherCondition = 'heatwave';
  }

  const nightSunMult = isNight ? 0.08 : hour < 8 || hour > 16 ? 0.65 : 1;
  const sunlight = Math.round(clamp((wBase.sunlight + sParams.sunlightOffset) * nightSunMult, 0, 100));
  const humidity = Math.round(clamp(wBase.humidity + sParams.humidityOffset + (isNight ? 8 : 0), 18, 100));
  const rainfall = round1(Math.max(0, wBase.rainfall * sParams.rainfallMult * (isStorm ? 1.35 : 1)));
  const windSpeed = round1(Math.max(1, wBase.windSpeed * sParams.windMult * (isStorm ? 1.45 : 1)));

  // Evaporation interacts with temperature, sunlight, wind, and air humidity
  const tempFactor = Math.max(0.35, (currentTemperature - 4) / 22);
  const sunFactor = 0.45 + (sunlight / 100) * 0.9;
  const windFactor = 0.75 + Math.min(0.8, windSpeed / 28);
  const drynessFactor = 0.45 + ((100 - humidity) / 100) * 1.1;
  const rainSuppress = rainfall > 0 ? 0.25 : 1;
  const evaporation = round2(
    clamp(wBase.evapFactor * tempFactor * sunFactor * windFactor * drynessFactor * rainSuppress * 2.2, 0.1, 10)
  );

  const weatherName =
    weatherCondition === 'thunderstorm' || weatherCondition === 'cold_wave' || weatherCondition === 'heatwave'
      ? EXPANDED_WEATHER_NAMES[weatherCondition]
      : WEATHER_INFO[weather].name;

  return {
    currentSeason: season,
    currentWeather: weather,
    weatherCondition,
    weatherName,
    currentTemperature,
    humidity,
    sunlight,
    rainfall,
    windSpeed,
    evaporation,
    isNight,
    isFullMoon,
    isStorm,
  };
}

export function getClimateForecast24h(
  t: number,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): Array<{ hourLabel: string; weather: WeatherKey; env: EnvironmentState }> {
  const out: Array<{ hourLabel: string; weather: WeatherKey; env: EnvironmentState }> = [];
  for (let i = 0; i < 4; i++) {
    const targetT = t + i * 6;
    const h = Math.floor(((targetT % 24) + 24) % 24);
    const env = getEnvironmentState(targetT, config);
    out.push({
      hourLabel: i === 0 ? 'Hiện tại' : `+${i * 6}h (${h}:00)`,
      weather: env.currentWeather,
      env,
    });
  }
  return out;
}

// --- MODULE B: ADVANCED SOIL SYSTEM ---

/** pH nutrient bioavailability multiplier (peak around pH 6.2–7.0). */
export function calculateNutrientAbsorption(pH: number): number {
  const safePH = clamp(pH, 3.5, 9.5);
  const dist = Math.abs(safePH - 6.5);
  if (dist <= 0.5) return 1.04;
  if (dist <= 1.1) return round2(1.04 - (dist - 0.5) * 0.22);
  return round2(clamp(0.91 - (dist - 1.1) * 0.18, 0.52, 0.91));
}

/**
 * Soil Fertility is a composite index (0..100), NOT simply N+P+K sum.
 * Combines nutrient balance, organic matter, pH bioavailability, soil baseline, and drainage health.
 */
export function calculateSoilFertility(
  soil: Pick<PlotSoilState, 'soilType' | 'nitrogen' | 'phosphorus' | 'potassium' | 'organicMatter' | 'pH' | 'drainageEfficiency'>,
  _config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): number {
  const def = SOIL_TYPES[soil.soilType] || SOIL_TYPES.loam;
  const n = clamp(soil.nitrogen, 0, 100);
  const p = clamp(soil.phosphorus, 0, 100);
  const k = clamp(soil.potassium, 0, 100);
  const om = clamp(soil.organicMatter, 0, 100);
  const drain = clamp(soil.drainageEfficiency, 0, 100);

  // Harmonic-weighted nutrient adequacy (penalizes severe single-nutrient deficiency and >92 toxicity)
  const scoreNutrient = (v: number) => {
    if (v <= 75) return (v / 75) * 100;
    if (v <= 90) return 100 - (v - 75) * 0.4;
    return Math.max(70, 94 - (v - 90) * 2.4);
  };
  const nScore = scoreNutrient(n);
  const pScore = scoreNutrient(p);
  const kScore = scoreNutrient(k);
  const avgNPK = (nScore + pScore + kScore) / 3;
  const minNPK = Math.min(nScore, pScore, kScore);
  const nutrientIndex = avgNPK * 0.65 + minNPK * 0.35;

  const phFactor = calculateNutrientAbsorption(soil.pH);
  const phScore = clamp(phFactor * 96, 40, 100);

  const composite =
    nutrientIndex * 0.32 +
    om * 0.28 +
    phScore * 0.16 +
    def.baseFertility * 0.14 +
    drain * 0.1;

  return Math.round(clamp(composite, 0, 100));
}

export function computeDrainageEfficiency(
  soilType: SoilTypeKey,
  organicMatter: number,
  earthwormCount = 0
): number {
  const def = SOIL_TYPES[soilType] || SOIL_TYPES.loam;
  const omBonus = (clamp(organicMatter, 0, 100) - 45) * 0.16;
  const wormBonus = Math.min(18, Math.max(0, earthwormCount) * 4);
  return Math.round(clamp(def.drainageRate * 86 + omBonus + wormBonus, 18, 99));
}

export function createPlotSoilState(
  plotIdx: number,
  soilType: SoilTypeKey = 'loam',
  initialMoisture = 60,
  simTime = 0,
  earthwormCount = 0
): PlotSoilState {
  const def = SOIL_TYPES[soilType] || SOIL_TYPES.loam;
  const drainageEfficiency = computeDrainageEfficiency(soilType, def.baseOrganicMatter, earthwormCount);
  const base: PlotSoilState = {
    plotId: `plot-${plotIdx}`,
    soilType,
    moisture: round1(clamp(initialMoisture, 0, 100)),
    pH: round1(clamp(def.basePH, 3.5, 9.5)),
    nitrogen: def.baseN,
    phosphorus: def.baseP,
    potassium: def.baseK,
    organicMatter: def.baseOrganicMatter,
    fertility: def.baseFertility,
    drainageEfficiency,
    waterlogHours: 0,
    restHours: 0,
    consecutiveSameCrop: 0,
    harvestCount: 0,
    lastSimulationTime: simTime,
  };
  base.fertility = calculateSoilFertility(base);
  return base;
}

export function sanitizePlotSoil(raw: Partial<PlotSoilState> | undefined, plotIdx: number, fallbackMoist: number, simTime: number, earthwormCount = 0): PlotSoilState {
  const validType: SoilTypeKey =
    raw?.soilType && SOIL_TYPE_KEYS.includes(raw.soilType) ? raw.soilType : 'loam';
  const def = SOIL_TYPES[validType];
  const organicMatter = round1(clamp(typeof raw?.organicMatter === 'number' ? raw.organicMatter : def.baseOrganicMatter, 0, 100));
  const drainageEfficiency = computeDrainageEfficiency(validType, organicMatter, earthwormCount);
  const soil: PlotSoilState = {
    plotId: typeof raw?.plotId === 'string' && raw.plotId ? raw.plotId : `plot-${plotIdx}`,
    soilType: validType,
    moisture: round1(clamp(typeof raw?.moisture === 'number' ? raw.moisture : fallbackMoist, 0, 100)),
    pH: round1(clamp(typeof raw?.pH === 'number' ? raw.pH : def.basePH, 3.5, 9.5)),
    nitrogen: round1(clamp(typeof raw?.nitrogen === 'number' ? raw.nitrogen : def.baseN, 0, 100)),
    phosphorus: round1(clamp(typeof raw?.phosphorus === 'number' ? raw.phosphorus : def.baseP, 0, 100)),
    potassium: round1(clamp(typeof raw?.potassium === 'number' ? raw.potassium : def.baseK, 0, 100)),
    organicMatter,
    fertility: 0,
    drainageEfficiency,
    waterlogHours: Math.max(0, typeof raw?.waterlogHours === 'number' && Number.isFinite(raw.waterlogHours) ? raw.waterlogHours : 0),
    restHours: Math.max(0, typeof raw?.restHours === 'number' && Number.isFinite(raw.restHours) ? raw.restHours : 0),
    ...(typeof raw?.lastPlantId === 'string' && raw.lastPlantId ? { lastPlantId: raw.lastPlantId } : {}),
    consecutiveSameCrop: Math.max(0, Math.floor(typeof raw?.consecutiveSameCrop === 'number' && Number.isFinite(raw.consecutiveSameCrop) ? raw.consecutiveSameCrop : 0)),
    harvestCount: Math.max(0, Math.floor(typeof raw?.harvestCount === 'number' && Number.isFinite(raw.harvestCount) ? raw.harvestCount : 0)),
    lastSimulationTime: typeof raw?.lastSimulationTime === 'number' && Number.isFinite(raw.lastSimulationTime) ? raw.lastSimulationTime : simTime,
  };
  soil.fertility = calculateSoilFertility(soil);
  return soil;
}

export function createInitialEcoSystemState(
  plots: GameState['plots'],
  t: number,
  helpers?: Partial<Record<HelperKey, number>>,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): EcoSystemState {
  const worms = helpers?.giun_dat || 0;
  const plotSoils: Record<string, PlotSoilState> = {};
  plots.forEach((p, idx) => {
    plotSoils[String(idx)] = createPlotSoilState(idx, 'loam', p ? p.moist : 55, t, worms);
  });
  return {
    schemaVersion: ECOSYSTEM_SCHEMA_VERSION,
    migratedAt: t,
    migrationGraceUntil: t + config.migrationGraceHours,
    plotSoils,
    waterConsumedTotal: 0,
    waterConsumedToday: 0,
    waterConsumedDay: Math.floor(t / 24),
    logs: [],
  };
}

/** Creates a defensive rollback snapshot before migrating eco state. */
export function createMigrationSnapshot(state: GameState): string | null {
  try {
    return JSON.stringify({
      plots: state.plots,
      eco: state.eco ?? null,
    });
  } catch {
    return null;
  }
}

/** Ensures every plot (active or empty) has a valid sanitized PlotSoilState without disturbing existing progress. */
export function ensureEcosystemState(
  state: GameState,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): EcoSystemState {
  const rawEco = state.eco;
  const worms = state.helpers?.giun_dat || 0;
  const curDay = Math.floor(state.t / 24);
  const plotSoils: Record<string, PlotSoilState> = {};

  const isFirstMigration = !rawEco || typeof rawEco.schemaVersion !== 'number';
  const migratedAt = isFirstMigration ? state.t : rawEco.migratedAt;
  const migrationGraceUntil = isFirstMigration
    ? state.t + config.migrationGraceHours
    : typeof rawEco.migrationGraceUntil === 'number' && Number.isFinite(rawEco.migrationGraceUntil)
      ? rawEco.migrationGraceUntil
      : migratedAt + config.migrationGraceHours;

  for (let i = 0; i < state.plots.length; i++) {
    const key = String(i);
    const p = state.plots[i];
    const existing = rawEco?.plotSoils?.[key];
    // Always preserve existing plot.moist if plot is active and soil is freshly migrated
    const soil = sanitizePlotSoil(existing, i, p ? p.moist : 55, state.t, worms);
    if (p) {
      soil.moisture = round1(clamp(p.moist, 0, 100));
    }
    plotSoils[key] = soil;
  }

  return {
    schemaVersion: ECOSYSTEM_SCHEMA_VERSION,
    migratedAt,
    migrationGraceUntil,
    plotSoils,
    waterConsumedTotal:
      typeof rawEco?.waterConsumedTotal === 'number' && Number.isFinite(rawEco.waterConsumedTotal) && rawEco.waterConsumedTotal >= 0
        ? Math.floor(rawEco.waterConsumedTotal)
        : 0,
    waterConsumedToday:
      rawEco?.waterConsumedDay === curDay &&
      typeof rawEco?.waterConsumedToday === 'number' &&
      Number.isFinite(rawEco.waterConsumedToday) &&
      rawEco.waterConsumedToday >= 0
        ? Math.floor(rawEco.waterConsumedToday)
        : 0,
    waterConsumedDay: curDay,
    logs: Array.isArray(rawEco?.logs) ? rawEco.logs.slice(0, MAX_SIMULATION_LOGS) : [],
    ...(rawEco?.living ? { living: rawEco.living } : {}),
    ...(rawEco?.world ? { world: rawEco.world } : {}),
    ...(rawEco?.research ? { research: rawEco.research } : {}),
    ...(rawEco?.genetics ? { genetics: rawEco.genetics } : {}),
  };
}

export function getPlotSoil(state: GameState, plotIdx: number): PlotSoilState {
  const key = String(plotIdx);
  const p = state.plots[plotIdx];
  const worms = state.helpers?.giun_dat || 0;
  const existing = state.eco?.plotSoils?.[key];
  const soil = sanitizePlotSoil(existing, plotIdx, p ? p.moist : 55, state.t, worms);
  if (p) soil.moisture = round1(clamp(p.moist, 0, 100));
  return soil;
}

export function recordWaterConsumption(eco: EcoSystemState, day: number, amount: number): EcoSystemState {
  if (amount <= 0) return eco;
  const sameDay = eco.waterConsumedDay === day;
  return {
    ...eco,
    waterConsumedTotal: eco.waterConsumedTotal + amount,
    waterConsumedToday: sameDay ? eco.waterConsumedToday + amount : amount,
    waterConsumedDay: day,
  };
}

export function appendSimulationLog(eco: EcoSystemState, entry: EnvironmentSimulationLog): EcoSystemState {
  return {
    ...eco,
    logs: [entry, ...(eco.logs || [])].slice(0, MAX_SIMULATION_LOGS),
  };
}

// --- MODULE C: WATER BALANCE ENGINE ---

export interface WaterBalanceStepInput {
  soil: PlotSoilState;
  env: EnvironmentState;
  plantProfile: PlantEnvironmentProfile | null;
  hours: number;
  baseWaterFactor: number; // plant.water
  droughtResistMult: number;
  helperMoistMult: number;
  compatMoistMult: number;
  moistureEff: number;
  irrigationInput?: number;
}

export interface WaterBalanceStepOutput {
  nextMoisture: number;
  rainfallInput: number;
  irrigationInput: number;
  evaporationLoss: number;
  plantWaterUptake: number;
  drainageLoss: number;
}

/**
 * Moisture(t+1) = Moisture(t) + Rainfall + Irrigation - Evaporation - PlantUptake - DrainageLoss
 * Normalized per hour and clamped to [0, 100].
 */
export function stepWaterBalance(input: WaterBalanceStepInput): WaterBalanceStepOutput {
  const {
    soil,
    env,
    plantProfile,
    hours,
    baseWaterFactor,
    droughtResistMult,
    helperMoistMult,
    compatMoistMult,
    moistureEff,
    irrigationInput = 0,
  } = input;

  const soilDef = SOIL_TYPES[soil.soilType] || SOIL_TYPES.loam;
  const omRetentionBonus = 1 - ((clamp(soil.organicMatter, 0, 100) - 50) / 100) * 0.16;

  // Rainfall input (scaled slightly by moisture efficiency)
  const rainfallInput =
    env.rainfall > 0 ? env.rainfall * (0.62 + soilDef.waterRetention * 0.25) * moistureEff * hours : 0;

  // Evaporation loss depends on climate evaporation, soil retention, and organic matter
  const rawEvap =
    env.rainfall > 0
      ? 0
      : env.evaporation *
        (1.32 - soilDef.waterRetention * 0.65) *
        omRetentionBonus *
        helperMoistMult *
        0.58 *
        hours;
  const evaporationLoss = Math.max(0, rawEvap);

  // Plant water uptake scaled by species water requirement and drought resistance
  const waterReqMult =
    plantProfile?.waterRequirement === 'high' ? 1.15 : plantProfile?.waterRequirement === 'low' ? 0.72 : 0.95;
  const plantWaterUptake =
    plantProfile && env.rainfall <= 0
      ? ((baseWaterFactor * 24 * waterReqMult * droughtResistMult * compatMoistMult * helperMoistMult * hours) / 24) * 0.45
      : plantProfile
        ? baseWaterFactor * 0.18 * hours
        : 0;

  const tentative = soil.moisture + rainfallInput + irrigationInput - evaporationLoss - plantWaterUptake;

  // Excess drainage when above soil holding capacity (faster on sandy/loam, very slow on clay)
  const holdingCap = 72 + soilDef.waterRetention * 20;
  let drainageLoss = 0;
  if (tentative > holdingCap) {
    const drainNorm = clamp(soil.drainageEfficiency / 100, 0.18, 0.99);
    drainageLoss = (tentative - holdingCap) * drainNorm * 0.16 * hours;
  }

  const nextMoisture = clamp(tentative - drainageLoss, 0, 100);

  return {
    nextMoisture: round2(nextMoisture),
    rainfallInput: round2(rainfallInput),
    irrigationInput: round2(irrigationInput),
    evaporationLoss: round2(evaporationLoss),
    plantWaterUptake: round2(plantWaterUptake),
    drainageLoss: round2(drainageLoss),
  };
}

// --- MODULE D: PLANT ENVIRONMENT PROFILES & COMPATIBILITY ---

const ARCHETYPE_ECO_PROFILES: Record<
  string,
  Omit<PlantEnvironmentProfile, 'plantId' | 'nutrientRequirement' | 'isDefaultProfile'>
> = {
  raumuong: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 27, temperatureTolerance: 7, preferredSoil: 'alluvial', optimalPH: 6.3, phTolerance: 0.9, waterRequirement: 'high', optimalMoistureMin: 55, optimalMoistureMax: 90, droughtTolerance: 0.25, floodTolerance: 0.85 },
  xalach: { preferredSeason: 'spring', secondarySeasons: ['autumn', 'winter'], optimalTemperature: 19, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 6.5, phTolerance: 0.7, waterRequirement: 'medium', optimalMoistureMin: 48, optimalMoistureMax: 80, droughtTolerance: 0.3, floodTolerance: 0.4 },
  cachua: { preferredSeason: 'spring', secondarySeasons: ['summer', 'autumn'], optimalTemperature: 24, temperatureTolerance: 6, preferredSoil: 'loam', optimalPH: 6.4, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 80, droughtTolerance: 0.45, floodTolerance: 0.35 },
  huongduong: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 26, temperatureTolerance: 8, preferredSoil: 'alluvial', optimalPH: 6.6, phTolerance: 0.9, waterRequirement: 'medium', optimalMoistureMin: 40, optimalMoistureMax: 78, droughtTolerance: 0.65, floodTolerance: 0.3 },
  hoahong: { preferredSeason: 'spring', secondarySeasons: ['autumn'], optimalTemperature: 21, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 6.3, phTolerance: 0.7, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 78, droughtTolerance: 0.4, floodTolerance: 0.25 },
  ot: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 27, temperatureTolerance: 7, preferredSoil: 'sandy', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'low', optimalMoistureMin: 35, optimalMoistureMax: 72, droughtTolerance: 0.72, floodTolerance: 0.2 },
  dualeo: { preferredSeason: 'summer', secondarySeasons: ['spring'], optimalTemperature: 25, temperatureTolerance: 6, preferredSoil: 'loam', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'high', optimalMoistureMin: 52, optimalMoistureMax: 85, droughtTolerance: 0.35, floodTolerance: 0.4 },
  dautay: { preferredSeason: 'winter', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 18, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 6.0, phTolerance: 0.7, waterRequirement: 'medium', optimalMoistureMin: 48, optimalMoistureMax: 78, droughtTolerance: 0.35, floodTolerance: 0.3 },
  carot: { preferredSeason: 'autumn', secondarySeasons: ['spring', 'winter'], optimalTemperature: 20, temperatureTolerance: 7, preferredSoil: 'sandy', optimalPH: 6.4, phTolerance: 0.8, waterRequirement: 'low', optimalMoistureMin: 38, optimalMoistureMax: 75, droughtTolerance: 0.55, floodTolerance: 0.25 },
  bap: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 26, temperatureTolerance: 7, preferredSoil: 'alluvial', optimalPH: 6.4, phTolerance: 0.9, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 82, droughtTolerance: 0.55, floodTolerance: 0.35 },
  bido: { preferredSeason: 'autumn', secondarySeasons: ['summer', 'spring'], optimalTemperature: 24, temperatureTolerance: 7, preferredSoil: 'loam', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 80, droughtTolerance: 0.5, floodTolerance: 0.35 },
  duahau: { preferredSeason: 'summer', secondarySeasons: ['spring'], optimalTemperature: 28, temperatureTolerance: 7, preferredSoil: 'sandy', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 40, optimalMoistureMax: 76, droughtTolerance: 0.68, floodTolerance: 0.22 },
  khoaitay: { preferredSeason: 'autumn', secondarySeasons: ['winter', 'spring'], optimalTemperature: 19, temperatureTolerance: 6, preferredSoil: 'loam', optimalPH: 5.9, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 42, optimalMoistureMax: 76, droughtTolerance: 0.45, floodTolerance: 0.25 },
  cucai: { preferredSeason: 'autumn', secondarySeasons: ['spring', 'winter'], optimalTemperature: 19, temperatureTolerance: 7, preferredSoil: 'loam', optimalPH: 6.4, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 78, droughtTolerance: 0.42, floodTolerance: 0.3 },
  hanh: { preferredSeason: 'spring', secondarySeasons: ['autumn', 'winter'], optimalTemperature: 21, temperatureTolerance: 7, preferredSoil: 'alluvial', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 80, droughtTolerance: 0.45, floodTolerance: 0.35 },
  bapcai: { preferredSeason: 'winter', secondarySeasons: ['autumn', 'spring'], optimalTemperature: 18, temperatureTolerance: 6, preferredSoil: 'alluvial', optimalPH: 6.6, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 48, optimalMoistureMax: 82, droughtTolerance: 0.38, floodTolerance: 0.4 },
  catim: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 26, temperatureTolerance: 7, preferredSoil: 'loam', optimalPH: 6.3, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 80, droughtTolerance: 0.5, floodTolerance: 0.32 },
  dauque: { preferredSeason: 'spring', secondarySeasons: ['autumn', 'summer'], optimalTemperature: 23, temperatureTolerance: 7, preferredSoil: 'loam', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 78, droughtTolerance: 0.52, floodTolerance: 0.3 },
  cuc: { preferredSeason: 'autumn', secondarySeasons: ['spring'], optimalTemperature: 21, temperatureTolerance: 7, preferredSoil: 'sandy', optimalPH: 6.6, phTolerance: 0.9, waterRequirement: 'low', optimalMoistureMin: 35, optimalMoistureMax: 72, droughtTolerance: 0.72, floodTolerance: 0.25 },
  tulip: { preferredSeason: 'winter', secondarySeasons: ['spring'], optimalTemperature: 16, temperatureTolerance: 6, preferredSoil: 'sandy', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'low', optimalMoistureMin: 36, optimalMoistureMax: 70, droughtTolerance: 0.55, floodTolerance: 0.18 },
  tree: { preferredSeason: 'spring', secondarySeasons: ['summer', 'autumn'], optimalTemperature: 25, temperatureTolerance: 8, preferredSoil: 'alluvial', optimalPH: 6.3, phTolerance: 0.9, waterRequirement: 'medium', optimalMoistureMin: 42, optimalMoistureMax: 82, droughtTolerance: 0.6, floodTolerance: 0.42 },
  spike: { preferredSeason: 'summer', secondarySeasons: ['spring'], optimalTemperature: 27, temperatureTolerance: 8, preferredSoil: 'sandy', optimalPH: 6.8, phTolerance: 0.9, waterRequirement: 'low', optimalMoistureMin: 30, optimalMoistureMax: 68, droughtTolerance: 0.82, floodTolerance: 0.18 },
  lotus: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 26, temperatureTolerance: 7, preferredSoil: 'clay', optimalPH: 6.2, phTolerance: 0.9, waterRequirement: 'high', optimalMoistureMin: 68, optimalMoistureMax: 96, droughtTolerance: 0.2, floodTolerance: 0.98 },
  dua: { preferredSeason: 'summer', secondarySeasons: ['autumn'], optimalTemperature: 27, temperatureTolerance: 7, preferredSoil: 'sandy', optimalPH: 5.8, phTolerance: 0.9, waterRequirement: 'low', optimalMoistureMin: 34, optimalMoistureMax: 72, droughtTolerance: 0.8, floodTolerance: 0.22 },
  chuoi: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 27, temperatureTolerance: 6, preferredSoil: 'alluvial', optimalPH: 6.2, phTolerance: 0.8, waterRequirement: 'high', optimalMoistureMin: 56, optimalMoistureMax: 88, droughtTolerance: 0.35, floodTolerance: 0.58 },
  long: { preferredSeason: 'summer', secondarySeasons: ['spring'], optimalTemperature: 28, temperatureTolerance: 8, preferredSoil: 'sandy', optimalPH: 6.4, phTolerance: 0.9, waterRequirement: 'low', optimalMoistureMin: 30, optimalMoistureMax: 68, droughtTolerance: 0.85, floodTolerance: 0.15 },
  lan: { preferredSeason: 'spring', secondarySeasons: ['autumn', 'winter'], optimalTemperature: 21, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 5.8, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 48, optimalMoistureMax: 80, droughtTolerance: 0.4, floodTolerance: 0.28 },
  bamboo: { preferredSeason: 'spring', secondarySeasons: ['summer', 'autumn'], optimalTemperature: 23, temperatureTolerance: 9, preferredSoil: 'loam', optimalPH: 6.4, phTolerance: 1.0, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 85, droughtTolerance: 0.65, floodTolerance: 0.55 },
  mushroom: { preferredSeason: 'autumn', secondarySeasons: ['winter', 'spring'], optimalTemperature: 20, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 6.0, phTolerance: 0.8, waterRequirement: 'high', optimalMoistureMin: 60, optimalMoistureMax: 90, droughtTolerance: 0.2, floodTolerance: 0.72 },
  cactus: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 30, temperatureTolerance: 9, preferredSoil: 'sandy', optimalPH: 7.1, phTolerance: 1.0, waterRequirement: 'low', optimalMoistureMin: 20, optimalMoistureMax: 58, droughtTolerance: 0.95, floodTolerance: 0.1 },
  palm: { preferredSeason: 'summer', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 27, temperatureTolerance: 7, preferredSoil: 'sandy', optimalPH: 6.7, phTolerance: 0.9, waterRequirement: 'medium', optimalMoistureMin: 40, optimalMoistureMax: 78, droughtTolerance: 0.72, floodTolerance: 0.42 },
  bonsai: { preferredSeason: 'autumn', secondarySeasons: ['spring', 'winter'], optimalTemperature: 21, temperatureTolerance: 7, preferredSoil: 'humus', optimalPH: 6.3, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 44, optimalMoistureMax: 76, droughtTolerance: 0.5, floodTolerance: 0.3 },
  berry: { preferredSeason: 'autumn', secondarySeasons: ['spring', 'winter'], optimalTemperature: 19, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 5.7, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 48, optimalMoistureMax: 80, droughtTolerance: 0.38, floodTolerance: 0.3 },
  herb: { preferredSeason: 'spring', secondarySeasons: ['autumn', 'summer'], optimalTemperature: 22, temperatureTolerance: 7, preferredSoil: 'loam', optimalPH: 6.5, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 44, optimalMoistureMax: 78, droughtTolerance: 0.48, floodTolerance: 0.32 },
  bell: { preferredSeason: 'spring', secondarySeasons: ['autumn'], optimalTemperature: 20, temperatureTolerance: 6, preferredSoil: 'humus', optimalPH: 6.1, phTolerance: 0.8, waterRequirement: 'medium', optimalMoistureMin: 48, optimalMoistureMax: 80, droughtTolerance: 0.35, floodTolerance: 0.32 },
  crystal: { preferredSeason: 'winter', secondarySeasons: ['spring', 'autumn'], optimalTemperature: 19, temperatureTolerance: 9, preferredSoil: 'humus', optimalPH: 6.4, phTolerance: 1.0, waterRequirement: 'medium', optimalMoistureMin: 45, optimalMoistureMax: 84, droughtTolerance: 0.6, floodTolerance: 0.55 },
};

const DEFAULT_PLANT_PROFILE: Omit<PlantEnvironmentProfile, 'plantId' | 'nutrientRequirement'> = {
  preferredSeason: 'spring',
  secondarySeasons: ['summer', 'autumn'],
  optimalTemperature: 23,
  temperatureTolerance: 9,
  preferredSoil: 'loam',
  optimalPH: 6.5,
  phTolerance: 1.0,
  waterRequirement: 'medium',
  optimalMoistureMin: 40,
  optimalMoistureMax: 85,
  droughtTolerance: 0.55,
  floodTolerance: 0.45,
  isDefaultProfile: true,
};

/** Derives target soil NPK (0..100) from existing plant 4-part recipe without altering recipe data. */
function deriveNutrientRequirement(mix: Record<MaterialKey, number>): { n: number; p: number; k: number } {
  return {
    n: Math.round(clamp(32 + mix.co * 13, 25, 85)),
    p: Math.round(clamp(32 + mix.xuong * 13, 25, 85)),
    k: Math.round(clamp(32 + mix.chuoi * 13, 25, 85)),
  };
}

export function getPlantEnvironmentProfile(plantId: string): PlantEnvironmentProfile {
  const def = PLANTS[plantId];
  if (!def) {
    return {
      plantId,
      ...DEFAULT_PLANT_PROFILE,
      nutrientRequirement: { n: 50, p: 50, k: 50 },
    };
  }
  const archKey = def.variantOf && ARCHETYPE_ECO_PROFILES[def.variantOf] ? def.variantOf : plantId;
  const base = ARCHETYPE_ECO_PROFILES[archKey];
  if (!base) {
    return {
      plantId,
      ...DEFAULT_PLANT_PROFILE,
      nutrientRequirement: deriveNutrientRequirement(def.mix),
    };
  }
  return {
    plantId,
    ...base,
    // Higher tier plants have wider tolerance so rare crops feel rewarding, not frustrating
    temperatureTolerance: base.temperatureTolerance + (def.tier >= 5 ? 2 : 0),
    phTolerance: round1(base.phTolerance + (def.tier >= 5 ? 0.2 : 0)),
    nutrientRequirement: deriveNutrientRequirement(def.mix),
    isDefaultProfile: false,
  };
}

export function getCompatibilityTier(score: number): { tier: CompatibilityTier; label: string } {
  if (score >= 90) return { tier: 'ideal', label: 'Rất lý tưởng' };
  if (score >= 75) return { tier: 'good', label: 'Tốt' };
  if (score >= 50) return { tier: 'average', label: 'Trung bình' };
  if (score >= 25) return { tier: 'unfavorable', label: 'Không thuận lợi' };
  return { tier: 'harsh', label: 'Rất bất lợi' };
}

export function evaluateCompatibility(
  plantId: string,
  env: EnvironmentState,
  soil: PlotSoilState,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): CompatibilityReport {
  const profile = getPlantEnvironmentProfile(plantId);
  const seasonId = env.currentSeason.id;

  // 1. Season score
  const seasonScore = profile.isDefaultProfile
    ? 85
    : seasonId === profile.preferredSeason
      ? 100
      : profile.secondarySeasons.includes(seasonId)
        ? 82
        : 54;

  // 2. Temperature score
  const tempDiff = Math.abs(env.currentTemperature - profile.optimalTemperature);
  const temperatureScore =
    tempDiff <= profile.temperatureTolerance * 0.5
      ? 100
      : tempDiff <= profile.temperatureTolerance
        ? Math.round(clamp(100 - ((tempDiff - profile.temperatureTolerance * 0.5) / (profile.temperatureTolerance * 0.5)) * 22, 74, 100))
        : Math.round(clamp(74 - (tempDiff - profile.temperatureTolerance) * 5.2, 18, 74));

  // 3. Soil type score
  let soilScore = 76;
  if (soil.soilType === profile.preferredSoil) soilScore = 100;
  else if (soil.soilType === 'loam' || soil.soilType === 'alluvial' || soil.soilType === 'humus') soilScore = 84;
  else if (soil.soilType === 'sandy' && profile.waterRequirement === 'high') soilScore = 52;
  else if (soil.soilType === 'clay' && profile.floodTolerance < 0.3) soilScore = 56;
  else soilScore = 68;

  // 4. pH score
  const phDiff = Math.abs(soil.pH - profile.optimalPH);
  const phScore =
    phDiff <= profile.phTolerance * 0.5
      ? 100
      : phDiff <= profile.phTolerance
        ? Math.round(clamp(100 - ((phDiff - profile.phTolerance * 0.5) / (profile.phTolerance * 0.5)) * 22, 74, 100))
        : Math.round(clamp(74 - (phDiff - profile.phTolerance) * 26, 15, 74));

  // 5. Moisture score
  const m = soil.moisture;
  let moistureScore = 100;
  if (m < profile.optimalMoistureMin) {
    const gap = profile.optimalMoistureMin - m;
    const droughtMit = 1 - profile.droughtTolerance * 0.35;
    moistureScore = Math.round(clamp(100 - gap * 1.9 * droughtMit, 10, 99));
  } else if (m > profile.optimalMoistureMax) {
    const excess = m - profile.optimalMoistureMax;
    const floodMit = 1 - profile.floodTolerance * 0.45;
    moistureScore = Math.round(clamp(100 - excess * 2.8 * floodMit, 12, 99));
  }

  // 6. Nutrient (NPK + Fertility) score
  const req = profile.nutrientRequirement;
  const partScore = (have: number, need: number) => {
    if (have >= need) {
      if (have <= 90) return 100;
      return Math.round(clamp(100 - (have - 90) * 2.5, 72, 100));
    }
    return Math.round(clamp((have / Math.max(1, need)) * 96, 15, 96));
  };
  const nScore = partScore(soil.nitrogen, req.n);
  const pScore = partScore(soil.phosphorus, req.p);
  const kScore = partScore(soil.potassium, req.k);
  const nutrientScore = Math.round(clamp((nScore + pScore + kScore) * 0.28 + soil.fertility * 0.16, 15, 100));

  // Weighted overall Environmental Compatibility score
  const score = Math.round(
    clamp(
      seasonScore * 0.16 +
        temperatureScore * 0.18 +
        soilScore * 0.14 +
        phScore * 0.14 +
        moistureScore * 0.2 +
        nutrientScore * 0.18,
      0,
      100
    )
  );
  const { tier, label } = getCompatibilityTier(score);

  // Separate factors for growth calculation (never stalls indefinitely!)
  const waterFactor = round2(clamp(0.76 + (moistureScore / 100) * 0.3, 0.76, 1.06));
  const nutrientFactor = round2(clamp(0.78 + (nutrientScore / 100) * 0.32, 0.78, 1.1));
  const temperatureFactor = round2(clamp(0.8 + (temperatureScore / 100) * 0.26, 0.8, 1.06));
  const phFactor = round2(clamp(0.84 + (phScore / 100) * 0.2, 0.84, 1.04));
  const seasonBias = config.seasonParameters[seasonId].growthBias;

  const rawMult =
    (0.84 + (score / 100) * 0.4) *
    (waterFactor * 0.35 + nutrientFactor * 0.3 + temperatureFactor * 0.2 + phFactor * 0.15) *
    seasonBias;
  const growthMultiplier = round2(clamp(rawMult, config.minEnvGrowthMult, config.maxEnvGrowthMult));

  // Soft secondary effects on harvest yield, quality, blooming, and disease resistance
  const yieldBonusPct = Math.round(clamp((score - 65) * 0.35, -10, 15));
  const qualityScore = Math.round(clamp(score * 0.55 + soil.potassium * 0.25 + soil.fertility * 0.2, 10, 100));
  const bloomFactor = round2(clamp(0.85 + (soil.phosphorus / 100) * 0.25 + (seasonId === 'spring' ? 0.08 : 0), 0.8, 1.2));
  const diseaseResistFactor = round2(clamp(1.25 - (soil.potassium / 100) * 0.3 - (score / 100) * 0.18, 0.72, 1.25));

  // Diagnostics & recommendations
  const limitingFactors: string[] = [];
  const recommendations: string[] = [];
  const warnings: string[] = [];

  if (soil.nitrogen < req.n - 12) {
    limitingFactors.push('Thiếu Đạm (N)');
    recommendations.push('Cây đang thiếu Đạm (N). Bón phân giàu cỏ vụn hoặc phân hữu cơ.');
  } else if (soil.nitrogen > 90) {
    warnings.push('Thừa Đạm (N): có thể làm cây tốt lá nhưng kém hoa quả.');
  }

  if (soil.phosphorus < req.p - 12) {
    limitingFactors.push('Thiếu Lân (P)');
    recommendations.push('Cây đang thiếu Lân (P). Bổ sung bột xương hoặc phân khoáng vi lượng.');
  } else if (soil.phosphorus > 90) {
    warnings.push('Thừa Lân (P): có thể cản trở hấp thụ vi lượng khác.');
  }

  if (soil.potassium < req.k - 12) {
    limitingFactors.push('Thiếu Kali (K)');
    recommendations.push('Cây đang thiếu Kali (K). Bổ sung vỏ chuối hoặc phân hữu cơ tinh chọn.');
  } else if (soil.potassium > 90) {
    warnings.push('Thừa Kali (K): nên tạm ngưng bón thêm để cân bằng đất.');
  }

  if (m > config.waterlogThresholdPct) {
    limitingFactors.push('Đất úng nước');
    warnings.push('Độ ẩm đất quá cao, nguy cơ úng rễ.');
    recommendations.push('Tạm ngưng tưới, cân nhắc chuyển sang đất cát/đất thịt hoặc thả thêm giun đất.');
  } else if (m < profile.optimalMoistureMin - 10) {
    limitingFactors.push('Đất khô hạn');
    recommendations.push(`Độ ẩm đất thấp (${Math.round(m)}%). Hãy tưới thêm nước cho cây.`);
  }

  if (temperatureScore < 65) {
    limitingFactors.push('Nhiệt độ bất lợi');
    recommendations.push(`Nhiệt độ hiện tại (${env.currentTemperature}°C) không phù hợp với cây (ưa ${profile.optimalTemperature}°C).`);
  }

  if (phScore < 72) {
    limitingFactors.push('Độ pH lệch');
    recommendations.push(`Đất có pH chưa phù hợp (${soil.pH.toFixed(1)}, ưa ~${profile.optimalPH.toFixed(1)}). Bón phân vi sinh/hữu cơ để ổn định pH.`);
  }

  if (soilScore < 70) {
    limitingFactors.push('Loại đất chưa hợp');
    recommendations.push(`Nên dùng ${SOIL_TYPES[profile.preferredSoil].name} để đạt hiệu quả tối ưu.`);
  }

  if (seasonScore < 70) {
    limitingFactors.push('Trái mùa');
    recommendations.push(`Cây phát triển tốt nhất vào ${config.seasonParameters[profile.preferredSeason].name}.`);
  }

  if (recommendations.length === 0) {
    recommendations.push('Điều kiện môi trường đang rất thuận lợi cho cây phát triển.');
  }

  return {
    score,
    tier,
    label,
    breakdown: {
      season: seasonScore,
      temperature: temperatureScore,
      soil: soilScore,
      pH: phScore,
      moisture: moistureScore,
      nutrient: nutrientScore,
    },
    growthMultiplier,
    waterFactor,
    nutrientFactor,
    temperatureFactor,
    phFactor,
    yieldBonusPct,
    qualityScore,
    bloomFactor,
    diseaseResistFactor,
    limitingFactors,
    recommendations,
    warnings,
  };
}

export function evaluatePlotCompatibility(
  state: GameState,
  plotIdx: number,
  overridePlantId?: string,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): CompatibilityReport | null {
  const plantId = overridePlantId || state.plots[plotIdx]?.id;
  if (!plantId || !PLANTS[plantId]) return null;
  const env = getEnvironmentState(state.t, config);
  const soil = getPlotSoil(state, plotIdx);
  return evaluateCompatibility(plantId, env, soil, config);
}

// --- MODULE E: FERTILIZER, SOIL DEPLETION & RECOVERY ---

export interface FertilizerSoilDelta {
  n: number;
  p: number;
  k: number;
  om: number;
  phDelta?: number;
  phBufferToward?: number;
  drainageBoost?: boolean;
}

export const SPECIAL_FERTILIZER_SOIL_EFFECTS: Record<FertilizerKey, FertilizerSoilDelta> = {
  chem_fast: { n: 22, p: 18, k: 18, om: -3, phDelta: -0.25 },
  bio_shield: { n: 8, p: 8, k: 10, om: 16, phBufferToward: 6.5, drainageBoost: true },
  mineral_gold: { n: 6, p: 18, k: 22, om: 4, phBufferToward: 6.5 },
  organic_prime: { n: 16, p: 16, k: 16, om: 18, phBufferToward: 6.5 },
};

export function applyFertilizerToSoil(
  soil: PlotSoilState,
  delta: FertilizerSoilDelta,
  earthwormCount = 0
): { nextSoil: PlotSoilState; warnings: string[] } {
  const warnings: string[] = [];
  const rawN = soil.nitrogen + delta.n;
  const rawP = soil.phosphorus + delta.p;
  const rawK = soil.potassium + delta.k;

  if (rawN > 90) warnings.push('Cảnh báo: Đạm (N) đã vượt ngưỡng cao (>90).');
  if (rawP > 90) warnings.push('Cảnh báo: Lân (P) đã vượt ngưỡng cao (>90).');
  if (rawK > 90) warnings.push('Cảnh báo: Kali (K) đã vượt ngưỡng cao (>90).');

  let nextPH = soil.pH + (delta.phDelta || 0);
  if (typeof delta.phBufferToward === 'number') {
    nextPH = nextPH + (delta.phBufferToward - nextPH) * 0.35;
  }

  const nextOM = round1(clamp(soil.organicMatter + delta.om, 0, 100));
  const nextSoil: PlotSoilState = {
    ...soil,
    nitrogen: round1(clamp(rawN, 0, 100)),
    phosphorus: round1(clamp(rawP, 0, 100)),
    potassium: round1(clamp(rawK, 0, 100)),
    organicMatter: nextOM,
    pH: round1(clamp(nextPH, 3.5, 9.5)),
    drainageEfficiency: computeDrainageEfficiency(
      soil.soilType,
      nextOM,
      earthwormCount + (delta.drainageBoost ? 1 : 0)
    ),
  };
  nextSoil.fertility = calculateSoilFertility(nextSoil);
  return { nextSoil, warnings };
}

/** Converts a 4-part organic compost recipe {co, xuong, chuoi} into soil NPK & OM boosts. */
export function getCompostSoilDelta(recipe: Record<MaterialKey, number>): FertilizerSoilDelta {
  return {
    n: recipe.co * 8.5,
    p: recipe.xuong * 8.5,
    k: recipe.chuoi * 8.5,
    om: 10,
    phBufferToward: 6.5,
  };
}

/** Gentle soil nutrient uptake during growth (never drains soil harshly). */
export function applySoilNutrientStep(
  soil: PlotSoilState,
  plantId: string | null,
  hours: number,
  earthwormCount: number,
  config: EnvironmentConfig = DEFAULT_ECOSYSTEM_CONFIG
): PlotSoilState {
  const days = hours / 24;
  if (days <= 0) return soil;
  const def = SOIL_TYPES[soil.soilType] || SOIL_TYPES.loam;

  if (!plantId) {
    // Empty plot resting recovery
    const r = config.restingRecoveryPerDay;
    const nextOM = round1(clamp(soil.organicMatter + r.om * days, 0, 100));
    const next: PlotSoilState = {
      ...soil,
      nitrogen: round1(clamp(soil.nitrogen + r.n * days, 0, 100)),
      phosphorus: round1(clamp(soil.phosphorus + r.p * days, 0, 100)),
      potassium: round1(clamp(soil.potassium + r.k * days, 0, 100)),
      organicMatter: nextOM,
      pH: round1(clamp(soil.pH + (def.basePH - soil.pH) * Math.min(1, 0.08 * days), 3.5, 9.5)),
      drainageEfficiency: computeDrainageEfficiency(soil.soilType, nextOM, earthwormCount),
      restHours: round2(soil.restHours + hours),
      waterlogHours: 0,
    };
    next.fertility = calculateSoilFertility(next, config);
    return next;
  }

  const plantDef = PLANTS[plantId];
  const mix = plantDef?.mix || { co: 1, xuong: 1, chuoi: 2 };
  const retFactor = 1.25 - def.nutrientRetention * 0.55; // lower retention loses NPK slightly faster
  const sameCropMult = soil.consecutiveSameCrop >= 2 ? 1.18 : 1;
  const dep = config.soilDepletionPerDay;

  const nLoss = dep.n * (0.65 + mix.co * 0.25) * retFactor * sameCropMult * days;
  const pLoss = dep.p * (0.65 + mix.xuong * 0.25) * retFactor * sameCropMult * days;
  const kLoss = dep.k * (0.65 + mix.chuoi * 0.25) * retFactor * sameCropMult * days;
  const omLoss = dep.om * days * (earthwormCount > 0 ? Math.max(0.45, 1 - earthwormCount * 0.1) : 1);

  const nextOM = round1(clamp(soil.organicMatter - omLoss, 5, 100));
  const next: PlotSoilState = {
    ...soil,
    nitrogen: round1(clamp(soil.nitrogen - nLoss, 0, 100)),
    phosphorus: round1(clamp(soil.phosphorus - pLoss, 0, 100)),
    potassium: round1(clamp(soil.potassium - kLoss, 0, 100)),
    organicMatter: nextOM,
    drainageEfficiency: computeDrainageEfficiency(soil.soilType, nextOM, earthwormCount),
    restHours: 0,
  };
  next.fertility = calculateSoilFertility(next, config);
  return next;
}

/** Slight harvest depletion plus crop rotation tracking. */
export function applyHarvestSoilEffect(soil: PlotSoilState, harvestedPlantId: string): PlotSoilState {
  const isSame = soil.lastPlantId === harvestedPlantId;
  const next: PlotSoilState = {
    ...soil,
    nitrogen: round1(clamp(soil.nitrogen - 3.5, 0, 100)),
    phosphorus: round1(clamp(soil.phosphorus - 3, 0, 100)),
    potassium: round1(clamp(soil.potassium - 3.5, 0, 100)),
    organicMatter: round1(clamp(soil.organicMatter - 1.2, 5, 100)),
    harvestCount: soil.harvestCount + 1,
    lastPlantId: harvestedPlantId,
    consecutiveSameCrop: isSame ? soil.consecutiveSameCrop + 1 : 1,
  };
  next.fertility = calculateSoilFertility(next);
  return next;
}

/** Crop rotation bonus when planting a different species after resting or previous harvest. */
export function applyCropRotationBonus(soil: PlotSoilState, newPlantId: string): PlotSoilState {
  if (!soil.lastPlantId || soil.lastPlantId === newPlantId) {
    return soil;
  }
  const next: PlotSoilState = {
    ...soil,
    nitrogen: round1(clamp(soil.nitrogen + 4, 0, 100)),
    phosphorus: round1(clamp(soil.phosphorus + 3, 0, 100)),
    potassium: round1(clamp(soil.potassium + 3, 0, 100)),
    organicMatter: round1(clamp(soil.organicMatter + 2.5, 0, 100)),
    consecutiveSameCrop: 0,
  };
  next.fertility = calculateSoilFertility(next);
  return next;
}

/** Safely switch soil type on a plot without losing the planted crop, growth, or moisture. */
export function switchPlotSoilType(
  soil: PlotSoilState,
  newSoilType: SoilTypeKey,
  earthwormCount = 0
): PlotSoilState {
  const def = SOIL_TYPES[newSoilType] || SOIL_TYPES.loam;
  const blendedOM = round1(clamp((soil.organicMatter * 0.4 + def.baseOrganicMatter * 0.6), 0, 100));
  const next: PlotSoilState = {
    ...soil,
    soilType: newSoilType,
    pH: round1(clamp((soil.pH * 0.3 + def.basePH * 0.7), 3.5, 9.5)),
    organicMatter: blendedOM,
    drainageEfficiency: computeDrainageEfficiency(newSoilType, blendedOM, earthwormCount),
    waterlogHours: newSoilType === 'sandy' ? 0 : Math.min(soil.waterlogHours, 2),
  };
  next.fertility = calculateSoilFertility(next);
  return next;
}

/** Returns soil moisture visual category for lightweight garden feedback. */
export function getSoilMoistureVisual(moisture: number): 'dry' | 'normal' | 'moist' | 'waterlogged' {
  if (moisture < 30) return 'dry';
  if (moisture > 92) return 'waterlogged';
  if (moisture >= 65) return 'moist';
  return 'normal';
}

export function getSoilSurfaceColor(soilType: SoilTypeKey, moisture: number): string {
  const def = SOIL_TYPES[soilType] || SOIL_TYPES.loam;
  if (moisture < 30) return def.surfaceDry;
  if (moisture > 82) return def.surfaceWet;
  return def.surfaceMoist;
}
