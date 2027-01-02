import { getPlantLevel, getPlantLevelBonuses, MAX_BATTLE_DECK, MAX_PLANT_LEVEL, MAX_SKILL_LEVEL } from './battle.ts';
import {
  BREAKTHROUGH_COSTS,
  BREED_RECIPES,
  COLLECTOR_NAMES,
  EVOLUTION_COSTS,
  EXHIBITION_THEMES,
  FERTILIZER_KEYS,
  FERTILIZERS,
  GACHA_SHARD_DROP_CHANCE,
  HELPERS,
  HELPER_KEYS,
  LEAF_TINT_PRESETS,
  MATERIAL_KEYS,
  MATERIALS,
  MAX_BREAKTHROUGH,
  MAX_EVOLUTION,
  MAX_GENE_TOTAL,
  MUTATION_ITEM_KEYS,
  MUTATIONS,
  NPC_NAMES,
  PLANT_IDS,
  PLANTS,
  SHARDS_PER_CARD,
  SKILL_MAT_KEYS,
  SPECIAL_MAT_KEYS,
  SPECIAL_MATS,
  SPECIAL_TRAITS,
  STARTER_PLANTS,
  THREATS,
  THREAT_KEYS,
  TIERS,
  WEATHER_INFO,
} from './data.ts';
import type {
  AfkSummary,
  ExhibitionEntry,
  ExhibitionState,
  FertilizerKey,
  GameState,
  HelperKey,
  LegacyPlantEntry,
  LifetimeStats,
  MarketOrder,
  MaterialKey,
  MutationItemKey,
  MutationKey,
  PlantSpecimen,
  PullResult,
  ResourceKey,
  SeedListing,
  SkillLevels,
  SkillMaterialKey,
  SpecialMaterialKey,
  SpecialTraitDef,
  ThreatKey,
  TraitLevels,
  WeatherCompatLevel,
  WeatherKey,
} from './types';

export const SAVE_KEY = 'vuonmam4';

export function localGameHour(): number {
  return (Date.now() - new Date().getTimezoneOffset() * 6e4) / 36e5;
}

export function getWeatherAt(t: number): WeatherKey {
  const keys: WeatherKey[] = [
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
  const idx = (Math.imul(Math.floor(t / 6), 2654435761) >>> 13) % keys.length;
  return keys[idx];
}

export function getWeatherCompatibility(
  plantId: string,
  weather: WeatherKey
): {
  level: WeatherCompatLevel;
  label: string;
  speedMult: number;
  moistMult: number;
  healthResist: number;
} {
  const def = PLANTS[plantId];
  if (!def) {
    return { level: 'normal', label: 'Bình thường', speedMult: 1, moistMult: 1, healthResist: 1 };
  }
  const prefs = def.preferredWeathers || ['nang_nhe', 'may'];
  const harsh = def.harshWeathers || ['gat'];
  if (prefs[0] === weather) {
    return { level: 'ideal', label: 'Rất hợp (+25%)', speedMult: 1.25, moistMult: 0.85, healthResist: 0.8 };
  }
  if (prefs.includes(weather)) {
    return { level: 'good', label: 'Tương thích (+10%)', speedMult: 1.1, moistMult: 0.92, healthResist: 0.9 };
  }
  if (harsh.includes(weather)) {
    return { level: 'harsh', label: 'Khắc nghiệt (-15%)', speedMult: 0.85, moistMult: 1.25, healthResist: 1.2 };
  }
  return { level: 'normal', label: 'Bình thường', speedMult: 1, moistMult: 1, healthResist: 1 };
}

export function getSkyMode(t: number): WeatherKey | 'night' {
  const h = ((t % 24) + 24) % 24;
  if (h < 6 || h >= 18) return 'night';
  return getWeatherAt(t);
}

/** Deterministic forecast for the next 24h in 6-hour blocks */
export function getWeatherForecast(t: number): Array<{ hourLabel: string; weather: WeatherKey }> {
  const out: Array<{ hourLabel: string; weather: WeatherKey }> = [];
  for (let i = 0; i < 4; i++) {
    const targetT = t + i * 6;
    const h = Math.floor(((targetT % 24) + 24) % 24);
    out.push({
      hourLabel: i === 0 ? 'Hiện tại' : `+${i * 6}h (${h}:00)`,
      weather: getWeatherAt(targetT),
    });
  }
  return out;
}

export function seededIdx(seed: number, mod: number): number {
  return (Math.imul(seed + 17, 2654435761) >>> 11) % mod;
}

export function getFeaturedPlantId(day: number): string {
  const pool = PLANT_IDS.filter((id) => PLANTS[id].tier >= 4);
  return pool[seededIdx(day, pool.length)];
}

export function getDailyHotCrops(day: number): string[] {
  const picks: string[] = [];
  let cursor = day * 7 + 3;
  while (picks.length < 3) {
    const id = PLANT_IDS[seededIdx(cursor++, PLANT_IDS.length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

export function generateDailyOrders(day: number, ownedIds: string[]): MarketOrder[] {
  const orders: MarketOrder[] = [];
  const pool = ownedIds.length >= 3 ? ownedIds : PLANT_IDS.filter((id) => PLANTS[id].tier <= 2);

  for (let i = 0; i < 3; i++) {
    const npc = NPC_NAMES[seededIdx(day * 5 + i * 11, NPC_NAMES.length)];
    const id1 = pool[seededIdx(day * 13 + i * 7, pool.length)];
    let id2 = pool[seededIdx(day * 19 + i * 17 + 3, pool.length)];
    if (id2 === id1 && pool.length > 1) {
      id2 = pool[(pool.indexOf(id1) + 1) % pool.length];
    }

    const tierMax = Math.max(PLANTS[id1].tier, PLANTS[id2].tier);
    const qty1 = i === 0 ? 2 : 1;
    const baseVal = PLANTS[id1].tier === 0 ? 20 : TIERS[PLANTS[id1].tier].basePrice;
    const needs = i === 0 ? [{ id: id1, qty: qty1 }] : [{ id: id1, qty: 1 }, { id: id2, qty: 1 }];

    const reward: Partial<Record<ResourceKey, number>> = {
      coin: Math.round(baseVal * (i === 0 ? 2.6 : 2.1) + 25 + tierMax * 18),
    };
    if (i === 0) {
      reward.water = 6;
      reward.co = 2;
      reward.xuong = 2;
      reward.chuoi = 2;
      reward.mineral_dust = 1;
    } else if (i === 1) {
      reward.tk = 1;
      reward.essence = 12 + tierMax * 5;
      reward.star_sap = 1;
    } else {
      reward.tk = 1;
      reward.water = 7;
      reward.essence = 18 + tierMax * 6;
      if (tierMax >= 2) reward.chrono_shard = 1;
      else reward.mineral_dust = 2;
    }

    orders.push({ id: `ord-${day}-${i}`, npc, needs, reward, claimed: false });
  }
  return orders;
}

/** Số thứ tự ngày chơi, bắt đầu từ 1. */
export function getPlayDay(state: GameState): number {
  return Math.max(1, state.day - (state.stats?.firstDay ?? state.day) + 1);
}

export function createEmptyStats(): LifetimeStats {
  return {
    totalHarvest: 0,
    totalWater: 0,
    totalCoinEarned: 0,
    totalSold: 0,
    totalOrders: 0,
    totalCompost: 0,
    totalPerfectFeed: 0,
    totalUniversalFeed: 0,
    totalBoostUsed: 0,
    totalBreed: 0,
    totalUpgrade: 0,
    totalRecycle: 0,
    totalQuizRight: 0,
    totalMemoryWin: 0,
    totalRiddleRight: 0,
    totalNpkRight: 0,
    totalBugTasks: 0,
    totalWeedTasks: 0,
    totalWellTasks: 0,
    totalCheckins: 0,
    totalAfkHours: 0,
    totalAutoWater: 0,
    totalAutoHarvest: 0,
    totalShopBuys: 0,
    totalTicketsSpent: 0,
    totalEssenceEarned: 0,
    maxStreak: 0,
    maxPuzzleStreak: 0,
    totalDaysPlayed: 1,
    totalThreatsCured: 0,
  };
}

export function createEmptyHelpers(): Record<HelperKey, number> {
  return {
    giun_dat: 0,
    chim_se: 0,
    bo_rua: 0,
    ong_mat: 0,
    buom_phan: 0,
    ech_xanh: 0,
    cu_meo: 0,
  };
}

export function createEmptyMutationItems(): Record<MutationItemKey, number> {
  return {
    moon_dust: 1,
    crystal_dew: 0,
    ancient_compost: 0,
  };
}

export function createEmptySpecialMats(): Record<SpecialMaterialKey, number> {
  return {
    star_sap: 2,
    chrono_shard: 0,
    ether_dew: 0,
    mineral_dust: 2,
  };
}

export function createEmptySkillMats(): Record<SkillMaterialKey, number> {
  return {
    skill_special_orb: 2,
    skill_active_blade: 2,
    skill_passive_root: 2,
    skill_support_dew: 2,
    skill_codex: 1,
  };
}

export function createEmptyFertilizers(): Record<FertilizerKey, number> {
  return {
    chem_fast: 0,
    bio_shield: 0,
    mineral_gold: 0,
    organic_prime: 0,
  };
}

export function isNightHour(t: number): boolean {
  const h = ((t % 24) + 24) % 24;
  return h < 6 || h >= 18;
}

/** Full moon occurs every 4 in-game days during night hours */
export function isFullMoon(t: number): boolean {
  const day = Math.floor(t / 24);
  return isNightHour(t) && ((day % 4) + 4) % 4 === 0;
}

/** Stormy rain occurs on alternating rain blocks */
export function isStormWeather(t: number): boolean {
  const w = getWeatherAt(t);
  return w === 'mua' && Math.floor(t / 6) % 2 === 1;
}

export function getMutationEnvironment(t: number): {
  label: string;
  naturalMutation: MutationKey;
  naturalChancePct: number;
  fullMoon: boolean;
  storm: boolean;
} {
  const fullMoon = isFullMoon(t);
  const storm = isStormWeather(t);
  const w = getWeatherAt(t);
  if (fullMoon) {
    return {
      label: 'Đêm Trăng Tròn',
      naturalMutation: 'luminous',
      naturalChancePct: 35,
      fullMoon: true,
      storm,
    };
  }
  if (storm) {
    return {
      label: 'Mưa Bão Sấm Sét',
      naturalMutation: 'crystal',
      naturalChancePct: 30,
      fullMoon: false,
      storm: true,
    };
  }
  if (w === 'gat') {
    return {
      label: 'Nắng Gắt Cổ Sinh',
      naturalMutation: 'ancient',
      naturalChancePct: 18,
      fullMoon: false,
      storm: false,
    };
  }
  if (w === 'mua') {
    return {
      label: 'Trời Mưa Mát',
      naturalMutation: 'crystal',
      naturalChancePct: 14,
      fullMoon: false,
      storm: false,
    };
  }
  if (w === 'suong_mu') {
    return {
      label: 'Sương Mù Huyền Ảo',
      naturalMutation: 'luminous',
      naturalChancePct: 12,
      fullMoon: false,
      storm: false,
    };
  }
  return {
    label: isNightHour(t) ? 'Đêm Quang' : WEATHER_INFO[w].name,
    naturalMutation: 'none',
    naturalChancePct: 0,
    fullMoon: false,
    storm: false,
  };
}

export function getLegacyBuffTotals(state: GameState): Record<LegacyPlantEntry['buffKind'], number> {
  const totals: Record<LegacyPlantEntry['buffKind'], number> = {
    growth: 0,
    mutation: 0,
    moist: 0,
    sell: 0,
    resist: 0,
  };
  for (const item of state.legacyPlants || []) {
    totals[item.buffKind] += item.buffValue;
  }
  return totals;
}

export function getPollinatorBonus(state: GameState): { inheritPct: number; mutationPct: number } {
  const h = state.helpers || createEmptyHelpers();
  const legacy = getLegacyBuffTotals(state);
  return {
    inheritPct: (h.ong_mat || 0) * 5 + (h.buom_phan || 0) * 4,
    mutationPct: (h.ong_mat || 0) * 3 + (h.buom_phan || 0) * 7 + legacy.mutation,
  };
}

export function getSpecimenPrice(spec: PlantSpecimen): number {
  const base = TIERS[PLANTS[spec.speciesId]?.tier || 0].basePrice;
  const mutMult = MUTATIONS[spec.mutation || 'none'].priceMult;
  const genMult = 1 + Math.min(8, Math.max(0, spec.generation - 1)) * 0.14;
  const traitSum = spec.traits.reduce((a, b) => a + b, 0);
  const purityMult = 0.85 + (spec.purity / 100) * 0.45;
  const hueBonus = spec.leafHue !== 0 ? 1.15 : 1;
  return Math.max(35, Math.round((base * 1.45 + traitSum * 18) * mutMult * genMult * purityMult * hueBonus));
}

export function getDailyExhibitionTheme(day: number) {
  return EXHIBITION_THEMES[((day % EXHIBITION_THEMES.length) + EXHIBITION_THEMES.length) % EXHIBITION_THEMES.length];
}

export function evaluateExhibitionScore(
  spec: PlantSpecimen,
  themeId: string
): { total: number; breakdown: string } {
  const tier = PLANTS[spec.speciesId]?.tier || 0;
  const traitSum = spec.traits.reduce((a, b) => a + b, 0);
  const mutBonus = MUTATIONS[spec.mutation || 'none'].exhibitionBonus;
  const hasHue = spec.leafHue !== 0;

  let total = 20 + tier * 10 + traitSum * 2 + spec.generation * 5;
  let breakdown = `Cấp cây +${tier * 10} · Gen +${traitSum * 2}`;

  if (themeId === 'brightest') {
    const mScore = mutBonus * 2 + Math.round(spec.mutationRate * 0.55);
    total += mScore;
    breakdown += ` · Đột biến +${mScore}`;
  } else if (themeId === 'rarest_color') {
    const cScore = (hasHue ? 42 : 0) + tier * 14 + Math.round(mutBonus * 0.9);
    total += cScore;
    breakdown += ` · Sắc lá +${cScore}`;
  } else if (themeId === 'pure_lineage') {
    const pScore = Math.round(spec.purity * 0.9) + spec.generation * 14;
    total += pScore;
    breakdown += ` · Phả hệ +${pScore}`;
  } else {
    const oScore = mutBonus + traitSum * 4 + (hasHue ? 18 : 0) + Math.round(spec.mutationRate * 0.4);
    total += oScore;
    breakdown += ` · Kỳ dị +${oScore}`;
  }

  return { total: Math.round(total), breakdown };
}

export function generateExhibitionRivals(day: number, themeId: string): ExhibitionEntry[] {
  const baseScores = [88, 124, 158, 198];
  const muts: MutationKey[] = ['none', 'luminous', 'crystal', 'ancient'];
  return baseScores.map((base, idx) => {
    const ownerName = COLLECTOR_NAMES[seededIdx(day * 17 + idx * 9 + 5, COLLECTOR_NAMES.length)];
    const speciesId = PLANT_IDS[seededIdx(day * 23 + idx * 13 + 7, PLANT_IDS.length)];
    const mutation = muts[seededIdx(day * 11 + idx * 5 + (themeId === 'brightest' ? 2 : 0), muts.length)];
    const jitter = seededIdx(day * 31 + idx * 7, 22);
    const generation = 1 + seededIdx(day * 3 + idx * 4, 4);
    return {
      rank: 0,
      ownerName,
      plantName: PLANTS[speciesId]?.n || 'Cây quý',
      speciesId,
      mutation,
      generation,
      score: base + jitter,
      isPlayer: false,
    };
  });
}

export function generateNpcSeedOffers(day: number): SeedListing[] {
  const muts: MutationKey[] = ['none', 'luminous', 'crystal', 'ancient'];
  const offers: SeedListing[] = [];
  for (let i = 0; i < 4; i++) {
    const sellerName = COLLECTOR_NAMES[seededIdx(day * 11 + i * 19 + 3, COLLECTOR_NAMES.length)];
    const pool = PLANT_IDS.filter((id) => PLANTS[id].tier >= (i >= 2 ? 2 : 1));
    const speciesId = pool[seededIdx(day * 29 + i * 7 + 1, pool.length)] || 'huongduong';
    const parentASpecies = PLANT_IDS[seededIdx(day * 13 + i * 5, 25)];
    const parentBSpecies = PLANT_IDS[seededIdx(day * 17 + i * 11 + 2, 25)];
    const mutRoll = seededIdx(day * 41 + i * 23, 100);
    const mutation: MutationKey =
      i === 3 ? 'ancient' : mutRoll < 35 ? 'luminous' : mutRoll < 65 ? 'crystal' : mutRoll < 80 ? muts[0] : 'ancient';
    const huePreset = LEAF_TINT_PRESETS[seededIdx(day * 7 + i * 3, LEAF_TINT_PRESETS.length)];
    const traits: TraitLevels = [
      seededIdx(day + i * 2, 4),
      seededIdx(day + i * 3 + 1, 4),
      seededIdx(day + i * 4 + 2, 3),
      seededIdx(day + i * 5 + 3, 3),
      seededIdx(day + i * 6 + 1, 4),
      seededIdx(day + i * 7 + 2, 4),
      seededIdx(day + i * 8 + 3, 3),
      seededIdx(day + i * 9 + 1, 3),
    ];
    const purity = 52 + seededIdx(day * 19 + i * 31, 44);
    const generation = 1 + (i >= 2 ? 1 : 0);
    const specimen: PlantSpecimen = {
      id: `npc-${day}-${i}`,
      speciesId,
      nickname: `${PLANTS[speciesId].n} F${generation}`,
      generation,
      parentASpecies,
      parentBSpecies,
      breederName: sellerName,
      mutation,
      leafHue: i >= 1 ? huePreset.hue : 0,
      traits,
      purity,
      mutationRate: mutation === 'none' ? 12 : 48 + seededIdx(day * 5 + i * 13, 38),
      environment: MUTATIONS[mutation].envLabel,
      createdAt: Date.now(),
    };
    const price = Math.round(getSpecimenPrice(specimen) * 0.92);
    offers.push({
      id: `offer-${day}-${i}`,
      sellerName,
      isPlayer: false,
      specimen,
      price,
      createdDay: day,
    });
  }
  return offers;
}

export function createInitialExhibition(day: number): ExhibitionState {
  const theme = getDailyExhibitionTheme(day);
  return {
    day,
    themeId: theme.id,
    enteredToday: false,
    lastEntries: generateExhibitionRivals(day, theme.id),
    trophies: 0,
    auction: null,
  };
}

export function getHelperGrowthMult(state: GameState): number {
  const h = state.helpers || createEmptyHelpers();
  let bonusPct = 0;
  for (const key of HELPER_KEYS) {
    bonusPct += (h[key] || 0) * HELPERS[key].growthBonusPct;
  }
  return 1 + bonusPct / 100;
}

export function getHelperMoistSaveMult(state: GameState): number {
  const h = state.helpers || createEmptyHelpers();
  let savePct = 0;
  for (const key of HELPER_KEYS) {
    savePct += (h[key] || 0) * HELPERS[key].moistSavePct;
  }
  return Math.max(0.45, 1 - savePct / 100);
}

export function getThreatCounterCount(state: GameState, threatId: ThreatKey): number {
  const h = state.helpers || createEmptyHelpers();
  const def = THREATS[threatId];
  return def.counterHelpers.reduce((sum, hk) => sum + (h[hk] || 0), 0);
}

export function createInitialState(): GameState {
  const t = localGameHour();
  const day = Math.floor(t / 24);
  const week = Math.floor(day / 7);
  const lv: Record<string, TraitLevels> = {};
  STARTER_PLANTS.forEach((id) => {
    lv[id] = [0, 0, 0, 0, 0, 0, 0, 0];
  });
  return {
    version: 4,
    t,
    last: Date.now(),
    fast: false,
    water: 15,
    coin: 80,
    tk: 10,
    essence: 20,
    universal: 1,
    boost: 0,
    m: { co: 6, xuong: 6, chuoi: 6 },
    bags: [],
    plots: [
      { id: 'raumuong', growth: 3.2, health: 4.5, moist: 64, fed: 0, threat: null },
      null,
      null,
    ],
    done: {},
    weekly: { claimed: {} },
    week,
    stats: { ...createEmptyStats(), firstDay: day },
    achClaimed: {},
    books: {
      water_weather: false,
      npk_compost: false,
      genetics_breed: false,
    },
    helpers: createEmptyHelpers(),
    autoWaterActive: {},
    afk: {
      enabled: false,
      autoWater: true,
      autoHarvest: false,
      autoReplant: false,
      startedAt: 0,
    },
    day,
    streak: 0,
    lastCheckinDay: -1,
    got: {},
    lv,
    dup: {},
    inv: {},
    pityRare: 0,
    pityEpic: 0,
    pityLeg: 0,
    totalPulls: 0,
    pullHistory: [],
    orders: generateDailyOrders(day, STARTER_PLANTS),
    ordersDay: day,
    discoveredRecipes: [],
    breedHistory: [],
    puzzleStreak: 0,
    sound: true,
    theme: 'light',
    mutationItems: createEmptyMutationItems(),
    specimens: [],
    geneExtracts: [],
    seedListings: [],
    npcSeedOffers: generateNpcSeedOffers(day),
    seedShopDay: day,
    exhibition: createInitialExhibition(day),
    legacyPlants: [],
    restorationDone: [],
    shards: {},
    breakthrough: {},
    evolution: {},
    specialTraits: {},
    specialMats: createEmptySpecialMats(),
    fertilizers: createEmptyFertilizers(),
    plantLv: {},
    battleDeck: ['raumuong', 'xalach', 'cachua'],
    skillMats: createEmptySkillMats(),
    skillLv: {},
  };
}

/** Migrate old 3- or 4-element trait arrays to 8 traits cleanly */
export function normalizeLv(raw: unknown): TraitLevels {
  if (Array.isArray(raw)) {
    // If legacy 4-trait order [speed, drought, yield, resist], map to new 8-trait order
    if (raw.length <= 4) {
      return [
        Number(raw[0]) || 0, // 0: Lớn nhanh
        Number(raw[2]) || 0, // 1: Sai quả
        0,                   // 2: Quang hợp mạnh
        0,                   // 3: Thu hoạch vàng
        Number(raw[1]) || 0, // 4: Chịu hạn
        Number(raw[3]) || 0, // 5: Kháng bệnh
        0,                   // 6: Ưa ẩm
        0,                   // 7: Bất tử di truyền
      ];
    }
    return [
      Number(raw[0]) || 0,
      Number(raw[1]) || 0,
      Number(raw[2]) || 0,
      Number(raw[3]) || 0,
      Number(raw[4]) || 0,
      Number(raw[5]) || 0,
      Number(raw[6]) || 0,
      Number(raw[7]) || 0,
    ];
  }
  return [0, 0, 0, 0, 0, 0, 0, 0];
}

export function hydrateState(raw: Partial<GameState>): GameState {
  const fallback = createInitialState();
  const lv: Record<string, TraitLevels> = {};
  if (raw.lv) {
    for (const [k, val] of Object.entries(raw.lv)) {
      if (PLANTS[k]) lv[k] = normalizeLv(val);
    }
  }
  STARTER_PLANTS.forEach((id) => {
    if (!lv[id]) lv[id] = [0, 0, 0, 0, 0, 0, 0, 0];
  });

  const finiteNonNeg = (v: unknown, def: number): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : def;
  const finiteInt = (v: unknown, def: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : def;

  const merged: GameState = {
    ...fallback,
    ...raw,
    version: 4,
    t: typeof raw.t === 'number' && Number.isFinite(raw.t) ? raw.t : fallback.t,
    last: finiteNonNeg(raw.last, fallback.last),
    water: finiteNonNeg(raw.water, fallback.water),
    coin: finiteNonNeg(raw.coin, fallback.coin),
    tk: finiteNonNeg(raw.tk, fallback.tk),
    essence: finiteNonNeg(raw.essence, fallback.essence),
    universal: finiteNonNeg(raw.universal, fallback.universal),
    boost: finiteNonNeg(raw.boost, fallback.boost),
    day: finiteInt(raw.day, fallback.day),
    streak: finiteNonNeg(raw.streak, fallback.streak),
    lastCheckinDay: finiteInt(raw.lastCheckinDay, fallback.lastCheckinDay),
    pityRare: finiteNonNeg(raw.pityRare, fallback.pityRare),
    pityEpic: finiteNonNeg(raw.pityEpic, fallback.pityEpic),
    pityLeg: finiteNonNeg(raw.pityLeg, fallback.pityLeg),
    totalPulls: finiteNonNeg(raw.totalPulls, fallback.totalPulls),
    puzzleStreak: finiteNonNeg(raw.puzzleStreak, fallback.puzzleStreak),
    lv,
    m: {
      co: finiteNonNeg(raw.m?.co, 5),
      xuong: finiteNonNeg(raw.m?.xuong, 5),
      chuoi: finiteNonNeg(raw.m?.chuoi, 5),
    },
    done: raw.done || {},
    weekly: raw.weekly ? { ...raw.weekly, claimed: raw.weekly.claimed || {} } : { claimed: {} },
    stats: {
      ...createEmptyStats(),
      ...(raw.stats || {}),
      // Ngày đầu chơi; người chơi cũ chưa có thì tính từ hôm nay
      firstDay: raw.stats?.firstDay ?? raw.day ?? fallback.day,
      battleCleared: Array.isArray(raw.stats?.battleCleared)
        ? Array.from(new Set(raw.stats.battleCleared.filter((n) => Number.isInteger(n) && n >= 1 && n <= 200))).sort((a, b) => a - b)
        : [],
      battleWins: typeof raw.stats?.battleWins === 'number' && Number.isFinite(raw.stats.battleWins) && raw.stats.battleWins > 0
        ? Math.floor(raw.stats.battleWins)
        : 0,
    },
    achClaimed: raw.achClaimed || {},
    books: { ...fallback.books, ...(raw.books || {}) },
    helpers: { ...createEmptyHelpers(), ...(raw.helpers || {}) },
    autoWaterActive: raw.autoWaterActive && typeof raw.autoWaterActive === 'object' ? { ...raw.autoWaterActive } : {},
    afk: { ...fallback.afk, ...(raw.afk || {}) },
    got: raw.got || {},
    dup: raw.dup || {},
    inv: raw.inv || {},
    bags: Array.isArray(raw.bags) ? raw.bags : [],
    plots: Array.isArray(raw.plots)
      ? raw.plots.map((p) => (p && PLANTS[p.id] ? p : null))
      : fallback.plots,
    pullHistory: Array.isArray(raw.pullHistory) ? raw.pullHistory.slice(0, 40) : [],
    discoveredRecipes: Array.isArray(raw.discoveredRecipes) ? raw.discoveredRecipes : [],
    breedHistory: Array.isArray(raw.breedHistory) ? raw.breedHistory.slice(0, 25) : [],
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    mutationItems: {
      ...createEmptyMutationItems(),
      ...(raw.mutationItems && typeof raw.mutationItems === 'object' ? raw.mutationItems : {}),
    },
    specimens: Array.isArray(raw.specimens) ? raw.specimens.slice(0, 50) : [],
    geneExtracts: Array.isArray(raw.geneExtracts) ? raw.geneExtracts.slice(0, 40) : [],
    seedListings: Array.isArray(raw.seedListings) ? raw.seedListings.slice(0, 20) : [],
    npcSeedOffers: Array.isArray(raw.npcSeedOffers) ? raw.npcSeedOffers.slice(0, 8) : [],
    seedShopDay: typeof raw.seedShopDay === 'number' ? raw.seedShopDay : -1,
    exhibition:
      raw.exhibition && typeof raw.exhibition === 'object'
        ? {
            ...createInitialExhibition(fallback.day),
            ...raw.exhibition,
            lastEntries: Array.isArray(raw.exhibition.lastEntries) ? raw.exhibition.lastEntries : [],
          }
        : createInitialExhibition(fallback.day),
    legacyPlants: Array.isArray(raw.legacyPlants) ? raw.legacyPlants.slice(0, 12) : [],
    restorationDone: Array.isArray(raw.restorationDone) ? raw.restorationDone : [],
    shards: raw.shards && typeof raw.shards === 'object' ? { ...raw.shards } : {},
    breakthrough: raw.breakthrough && typeof raw.breakthrough === 'object' ? { ...raw.breakthrough } : {},
    evolution: raw.evolution && typeof raw.evolution === 'object' ? { ...raw.evolution } : {},
    specialTraits: raw.specialTraits && typeof raw.specialTraits === 'object' ? { ...raw.specialTraits } : {},
    specialMats: {
      ...createEmptySpecialMats(),
      ...(raw.specialMats && typeof raw.specialMats === 'object' ? raw.specialMats : {}),
    },
    fertilizers: {
      ...createEmptyFertilizers(),
      ...(raw.fertilizers && typeof raw.fertilizers === 'object' ? raw.fertilizers : {}),
    },
    plantLv: (() => {
      const out: Record<string, number> = {};
      if (raw.plantLv && typeof raw.plantLv === 'object') {
        for (const [k, v] of Object.entries(raw.plantLv)) {
          if (PLANTS[k] && typeof v === 'number' && Number.isFinite(v)) {
            out[k] = Math.max(1, Math.min(MAX_PLANT_LEVEL, Math.floor(v)));
          }
        }
      }
      return out;
    })(),
    battleDeck: Array.isArray(raw.battleDeck)
      ? Array.from(new Set(raw.battleDeck.filter((id): id is string => typeof id === 'string' && Boolean(PLANTS[id]) && Boolean(lv[id])))).slice(0, MAX_BATTLE_DECK)
      : Object.keys(lv).slice(0, MAX_BATTLE_DECK),
    skillMats: {
      ...createEmptySkillMats(),
      ...(raw.skillMats && typeof raw.skillMats === 'object' ? raw.skillMats : {}),
    },
    skillLv: (() => {
      const out: Record<string, SkillLevels> = {};
      if (raw.skillLv && typeof raw.skillLv === 'object') {
        for (const [k, v] of Object.entries(raw.skillLv)) {
          if (PLANTS[k] && Array.isArray(v) && v.length === 4) {
            out[k] = [
              Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(v[0]) || 1))),
              Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(v[1]) || 1))),
              Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(v[2]) || 1))),
              Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(v[3]) || 1))),
            ];
          }
        }
      }
      return out;
    })(),
  };

  if (merged.ordersDay !== merged.day || merged.orders.length === 0) {
    merged.orders = generateDailyOrders(merged.day, Object.keys(merged.lv));
    merged.ordersDay = merged.day;
  }
  if (merged.seedShopDay !== merged.day || merged.npcSeedOffers.length === 0) {
    merged.npcSeedOffers = generateNpcSeedOffers(merged.day);
    merged.seedShopDay = merged.day;
  }
  if (merged.exhibition.day !== merged.day) {
    const theme = getDailyExhibitionTheme(merged.day);
    merged.exhibition = {
      ...merged.exhibition,
      day: merged.day,
      themeId: theme.id,
      enteredToday: false,
      lastEntries: generateExhibitionRivals(merged.day, theme.id),
      lastRank: undefined,
    };
  }
  merged.week = Math.floor(merged.day / 7);
  return merged;
}

export function loadState(): GameState {
  try {
    for (const key of [SAVE_KEY, 'vuonmam3', 'vuonmam2']) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GameState>;
        if (parsed && Array.isArray(parsed.plots)) {
          return hydrateState(parsed);
        }
      }
    }
    const rawV1 = localStorage.getItem('vuonmam');
    if (rawV1) {
      const o = JSON.parse(rawV1);
      if (o && o.m) {
        const next = createInitialState();
        next.water += Number(o.water) || 0;
        next.m = { co: Number(o.m.co) || 4, xuong: Number(o.m.xuong) || 4, chuoi: Number(o.m.chuoi) || 4 };
        if (o.pot && PLANTS[o.pot.id]) {
          next.plots[0] = {
            id: o.pot.id,
            growth: Number(o.pot.growth) || 0,
            health: Math.max(1, Number(o.pot.health) || 5),
            moist: 60,
            fed: 0,
          };
        }
        return next;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return createInitialState();
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

// --- 8 Gene Multiplier Helpers ---
export function getTraitLevels(state: GameState, plantId: string): TraitLevels {
  return state.lv[plantId] || [0, 0, 0, 0, 0, 0, 0, 0];
}

export function getGeneTotal(state: GameState, plantId: string): number {
  return getTraitLevels(state, plantId).reduce((a, b) => a + b, 0);
}

export function getBreakthroughLevel(state: GameState, plantId: string): number {
  return Math.min(MAX_BREAKTHROUGH, state.breakthrough?.[plantId] || 0);
}

export function getEvolutionStars(state: GameState, plantId: string): number {
  return Math.min(MAX_EVOLUTION, state.evolution?.[plantId] || 0);
}

export function pickSpecialTraitForSpecies(plantId: string): SpecialTraitDef {
  let hash = 0;
  for (let i = 0; i < plantId.length; i++) {
    hash = (hash * 31 + plantId.charCodeAt(i)) >>> 0;
  }
  return SPECIAL_TRAITS[hash % SPECIAL_TRAITS.length];
}

export function getSpecialTraitForPlant(state: GameState, plantId: string): SpecialTraitDef | null {
  const bt = getBreakthroughLevel(state, plantId);
  if (bt <= 0) return null;
  const savedId = state.specialTraits?.[plantId];
  return SPECIAL_TRAITS.find((tr) => tr.id === savedId) || pickSpecialTraitForSpecies(plantId);
}

export function getGrowthSpeed(state: GameState, plantId: string, weather?: WeatherKey): number {
  const levels = getTraitLevels(state, plantId);
  const totalUpgrades = levels.reduce((a, b) => a + b, 0);
  const sunBonus = weather === 'nang' || weather === 'nang_nhe' || weather === 'may' ? 0.1 * levels[2] : 0;
  const bt = getBreakthroughLevel(state, plantId);
  const evo = getEvolutionStars(state, plantId);
  const sp = getSpecialTraitForPlant(state, plantId);
  const btMult = 1 + bt * 0.12 + evo * 0.12 + (sp ? (sp.growthPct * (1 + (bt - 1) * 0.35)) / 100 : 0);
  const lvBonus = getPlantLevelBonuses(getPlantLevel(state, plantId));
  return (1 + 0.1 * levels[0] + sunBonus + 0.025 * totalUpgrades) * btMult * (1 + lvBonus.growthPct / 100);
}

export function getFertilizerBonusMult(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  const bt = getBreakthroughLevel(state, plantId);
  return 1 + 0.15 * levels[2] + bt * 0.1;
}

export function getGoldenHarvestChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  const sp = getSpecialTraitForPlant(state, plantId);
  return Math.min(95, levels[3] * 10 + getEvolutionStars(state, plantId) * 5 + (sp ? sp.dropPct : 0));
}

export function getDroughtResist(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  const sp = getSpecialTraitForPlant(state, plantId);
  const spSave = sp ? sp.moistSavePct / 100 : 0;
  return Math.max(0.25, (1 - 0.1 * levels[4]) * (1 - spSave));
}

export function getHealthDecayMult(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  const sp = getSpecialTraitForPlant(state, plantId);
  const spSave = sp ? sp.healthResistPct / 100 : 0;
  return Math.max(0.2, (1 - 0.12 * levels[5]) * (1 - spSave));
}

export function getBonusTicketChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return levels[5] * 6 + getEvolutionStars(state, plantId) * 3;
}

export function getSpecialMatDropChance(state: GameState, plantId: string): number {
  const tier = PLANTS[plantId]?.tier || 0;
  const sp = getSpecialTraitForPlant(state, plantId);
  const evo = getEvolutionStars(state, plantId);
  return Math.min(75, 16 + tier * 5 + evo * 4 + (sp ? Math.round(sp.dropPct * 0.5) : 0));
}

export function getMoistureEfficiency(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return 1 + 0.12 * levels[6];
}

export function getSellPrice(state: GameState, plantId: string, hotCrops?: string[]): number {
  const def = PLANTS[plantId];
  if (!def) return 0;
  const levels = getTraitLevels(state, plantId);
  const legacy = getLegacyBuffTotals(state);
  const bt = getBreakthroughLevel(state, plantId);
  const evo = getEvolutionStars(state, plantId);
  const sp = getSpecialTraitForPlant(state, plantId);
  const btSellMult = 1 + bt * 0.1 + evo * 0.22 + (sp ? sp.sellPct / 100 : 0);
  const lvBonus = getPlantLevelBonuses(getPlantLevel(state, plantId));
  const base =
    TIERS[def.tier].basePrice *
    (1 + 0.18 * levels[1]) *
    (1 + legacy.sell / 100) *
    btSellMult *
    (1 + lvBonus.sellPct / 100);
  const hotMult = hotCrops && hotCrops.includes(plantId) ? 1.35 : 1;
  return Math.round(base * hotMult);
}

export function getExtraYieldChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  const lvBonus = getPlantLevelBonuses(getPlantLevel(state, plantId));
  return Math.min(95, Math.round(levels[1] * 10 + getEvolutionStars(state, plantId) * 4 + lvBonus.extraYieldPct));
}

export function getUpgradeCost(currentLevel: number): number {
  return currentLevel + 1;
}

export function getResourceAmount(state: GameState, key: ResourceKey): number {
  if (key in MATERIALS) return state.m[key as MaterialKey] || 0;
  if (MUTATION_ITEM_KEYS.includes(key as MutationItemKey)) {
    return state.mutationItems?.[key as MutationItemKey] || 0;
  }
  if (SPECIAL_MAT_KEYS.includes(key as SpecialMaterialKey)) {
    return state.specialMats?.[key as SpecialMaterialKey] || 0;
  }
  if (SKILL_MAT_KEYS.includes(key as SkillMaterialKey)) {
    return state.skillMats?.[key as SkillMaterialKey] || 0;
  }
  if (FERTILIZER_KEYS.includes(key as FertilizerKey)) {
    return state.fertilizers?.[key as FertilizerKey] || 0;
  }
  return (state[key as keyof GameState] as number) || 0;
}

export function addResource(state: GameState, key: ResourceKey, amount: number): GameState {
  if (key in MATERIALS) {
    const mk = key as MaterialKey;
    return {
      ...state,
      m: { ...state.m, [mk]: Math.max(0, (state.m[mk] || 0) + amount) },
    };
  }
  if (MUTATION_ITEM_KEYS.includes(key as MutationItemKey)) {
    const ik = key as MutationItemKey;
    return {
      ...state,
      mutationItems: {
        ...createEmptyMutationItems(),
        ...(state.mutationItems || {}),
        [ik]: Math.max(0, (state.mutationItems?.[ik] || 0) + amount),
      },
    };
  }
  if (SPECIAL_MAT_KEYS.includes(key as SpecialMaterialKey)) {
    const sk = key as SpecialMaterialKey;
    return {
      ...state,
      specialMats: {
        ...createEmptySpecialMats(),
        ...(state.specialMats || {}),
        [sk]: Math.max(0, (state.specialMats?.[sk] || 0) + amount),
      },
    };
  }
  if (SKILL_MAT_KEYS.includes(key as SkillMaterialKey)) {
    const km = key as SkillMaterialKey;
    return {
      ...state,
      skillMats: {
        ...createEmptySkillMats(),
        ...(state.skillMats || {}),
        [km]: Math.max(0, (state.skillMats?.[km] || 0) + amount),
      },
    };
  }
  if (FERTILIZER_KEYS.includes(key as FertilizerKey)) {
    const fk = key as FertilizerKey;
    return {
      ...state,
      fertilizers: {
        ...createEmptyFertilizers(),
        ...(state.fertilizers || {}),
        [fk]: Math.max(0, (state.fertilizers?.[fk] || 0) + amount),
      },
    };
  }
  const current = (state[key as keyof GameState] as number) || 0;
  return {
    ...state,
    [key]: Math.max(0, current + amount),
    stats:
      key === 'coin' && amount > 0
        ? { ...state.stats, totalCoinEarned: state.stats.totalCoinEarned + amount }
        : key === 'essence' && amount > 0
          ? { ...state.stats, totalEssenceEarned: state.stats.totalEssenceEarned + amount }
          : state.stats,
  };
}

export function formatRecipe(mix: Record<MaterialKey, number>): string {
  return MATERIAL_KEYS.filter((k) => mix[k] > 0)
    .map((k) => `${mix[k]} ${MATERIALS[k].name.toLowerCase()}`)
    .join(', ');
}

export function findMatchingPlants(mix: Record<MaterialKey, number>): string[] {
  return PLANT_IDS.filter((id) => MATERIAL_KEYS.every((k) => PLANTS[id].mix[k] === mix[k]));
}

export function hasEnoughCost(state: GameState, cost: Partial<Record<ResourceKey, number>>): boolean {
  return Object.entries(cost).every(([k, qty]) => getResourceAmount(state, k as ResourceKey) >= (qty || 0));
}

/**
 * Advances simulation time, weather, moisture, growth, health, weekly/daily resets,
 * AND performs AFK/idle auto-water, auto-harvest, and auto-replant when enabled!
 */
export function advanceTickWithReport(
  prev: GameState,
  extraHours = 0
): { state: GameState; afkSummary?: AfkSummary } {
  const now = Date.now();
  let dt = Math.max(0, (now - prev.last) / 36e5) * (prev.fast ? 1440 : 1) + extraHours;
  dt = Math.min(dt, 720);

  let t = prev.t;
  let water = prev.water;
  let tk = prev.tk;
  const inv = { ...prev.inv };
  const got = { ...prev.got };
  const stats = { ...prev.stats };
  const weekly = { ...prev.weekly, claimed: { ...(prev.weekly.claimed || {}) } };
  const done = { ...prev.done };
  const plots = prev.plots.map((p) => (p ? { ...p, threat: p.threat ? { ...p.threat } : null } : null));
  const autoWaterActive: Record<string, boolean> = { ...(prev.autoWaterActive || {}) };
  const legacyBuffs = getLegacyBuffTotals(prev);
  const helperGrowthMult = getHelperGrowthMult(prev) * (1 + legacyBuffs.growth / 100);
  const helperMoistMult = getHelperMoistSaveMult(prev) * Math.max(0.55, 1 - legacyBuffs.moist / 100);
  const totalHelpers = HELPER_KEYS.reduce((s, k) => s + ((prev.helpers && prev.helpers[k]) || 0), 0);

  let autoWatered = 0;
  let autoHarvested = 0;
  let ticketsEarned = 0;
  const elapsedForAfk = prev.afk.enabled ? dt : 0;

  let rem = dt;
  while (rem > 0) {
    const h = Math.min(1, rem);
    rem -= h;
    t += h;
    const w = getWeatherAt(t);
    const dryMult = WEATHER_INFO[w].dryMult;

    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const plotKey = String(i);
      if (!p || p.health <= 0) {
        autoWaterActive[plotKey] = false;
        continue;
      }
      const def = PLANTS[p.id];
      if (!def) continue;

      const compat = getWeatherCompatibility(p.id, w);
      const resist = getDroughtResist(prev, p.id);
      const speed = getGrowthSpeed(prev, p.id, w) * helperGrowthMult * compat.speedMult;
      const decayMult =
        getHealthDecayMult(prev, p.id) * Math.max(0.5, 1 - legacyBuffs.resist / 100) * compat.healthResist;
      const moistEff = getMoistureEfficiency(prev, p.id);
      const rainGain = WEATHER_INFO[w].rainGain;

      p.moist = Math.max(
        0,
        Math.min(
          100,
          p.moist +
            (rainGain > 0
              ? rainGain * moistEff * h
              : (-def.water * 30 * dryMult * resist * helperMoistMult * compat.moistMult * h) / 24)
        )
      );

      // Strict Smart Auto-Water Hysteresis: start when < 30%, stop when > 90%
      if (prev.afk.enabled && prev.afk.autoWater && p.growth < def.days) {
        if (p.moist < 30) {
          autoWaterActive[plotKey] = true;
        }
        if (autoWaterActive[plotKey]) {
          while (p.moist <= 90 && water > 0) {
            water--;
            p.moist = Math.min(100, p.moist + Math.round(30 * moistEff));
            autoWatered++;
            stats.totalAutoWater++;
            stats.totalWater++;
            weekly.water = (weekly.water || 0) + 1;
          }
          if (p.moist > 90) {
            autoWaterActive[plotKey] = false;
          }
        }
      } else {
        autoWaterActive[plotKey] = false;
      }

      // Threats (pests & diseases) & beneficial species defense
      let threatGrowthMult = 1;
      if (p.growth < def.days) {
        if (p.threat) {
          const counterCount = getThreatCounterCount(prev, p.threat.id);
          if (counterCount > 0 && Math.random() < Math.min(0.85, counterCount * 0.22 * h)) {
            p.threat = null;
            stats.totalThreatsCured = (stats.totalThreatsCured || 0) + 1;
          } else {
            const tDef = THREATS[p.threat.id];
            threatGrowthMult = tDef.growthPenalty;
            p.health = Math.max(0, p.health - tDef.healthDrainPerHour * p.threat.severity * decayMult * h);
          }
        } else {
          const resistGene = getTraitLevels(prev, p.id)[5];
          const defenseFactor = Math.max(0.15, (1 - totalHelpers * 0.08) * (1 - resistGene * 0.1));
          let outbreakChance = 0.006 * h * defenseFactor;
          if (p.moist > 92) outbreakChance += 0.015 * h * defenseFactor;
          if (w === 'gat' || w === 'mua') outbreakChance += 0.006 * h * defenseFactor;
          if (Math.random() < outbreakChance) {
            const pool: ThreatKey[] =
              p.moist > 92
                ? ['thoi_re', 'nam_moc']
                : w === 'mua'
                  ? ['dao_on', 'nam_moc', 'sau_la']
                  : w === 'gat'
                    ? ['bo_tri', 'rep_sap', 'sau_la']
                    : THREAT_KEYS;
            const chosen = pool[Math.floor(Math.random() * pool.length)];
            p.threat = { id: chosen, severity: 1, since: t };
          }
        }
      } else {
        p.threat = null;
      }

      const floodThreshold = 95 + getTraitLevels(prev, p.id)[6]; // trait 6 helps prevent flooding!
      const ok = p.moist >= 30 && p.moist <= Math.min(100, 90 + getTraitLevels(prev, p.id)[6]);
      const bad = p.moist < 15 || p.moist > Math.min(100, floodThreshold);

      p.growth = Math.min(
        def.days,
        p.growth + (h / 24) * speed * threatGrowthMult * (ok ? 1 : bad ? 0 : 0.4)
      );
      if (p.growth < def.days) {
        p.health = Math.max(0, Math.min(5, p.health + (bad ? (-h / 12) * decayMult : ok && !p.threat ? h / 24 : 0)));
      }

      // AFK auto-harvest
      if (prev.afk.enabled && prev.afk.autoHarvest && p.growth >= def.days && p.health > 0) {
        let qty = p.health > 3 ? 2 : 1;
        if (Math.random() * 100 < getExtraYieldChance(prev, p.id)) qty += 1;
        const bonusTk = Math.random() * 100 < getBonusTicketChance(prev, p.id) ? 1 : 0;
        const gainedTk = 1 + bonusTk;

        inv[p.id] = (inv[p.id] || 0) + qty;
        got[p.id] = (got[p.id] || 0) + qty;
        tk += gainedTk;
        ticketsEarned += gainedTk;
        autoHarvested++;
        stats.totalAutoHarvest++;
        stats.totalHarvest++;
        done.harvestCount = (done.harvestCount || 0) + 1;
        weekly.harvest = (weekly.harvest || 0) + 1;

        if (prev.afk.autoReplant) {
          plots[i] = { id: p.id, growth: 0, health: 5, moist: 55, fed: t - 24, threat: null };
        } else {
          plots[i] = null;
        }
        autoWaterActive[plotKey] = false;
      }
    }
  }

  if (prev.afk.enabled && elapsedForAfk > 0) {
    stats.totalAfkHours += elapsedForAfk;
  }

  const day = Math.floor(t / 24);
  const week = Math.floor(day / 7);
  const newDay = day !== prev.day;
  const newWeek = week !== prev.week;
  if (newDay) stats.totalDaysPlayed++;

  const seedListings = (prev.seedListings || []).map((listing) => {
    if (!listing.isPlayer || listing.sold) return listing;
    // Simulate organic offline buyer interest as days pass or chance every tick
    if (day > listing.createdDay || (dt > 0.25 && Math.random() < 0.08)) {
      return { ...listing, sold: true, soldCoin: listing.price };
    }
    return listing;
  });

  const nextState: GameState = {
    ...prev,
    t,
    last: now,
    water,
    tk,
    inv,
    got,
    stats,
    plots,
    autoWaterActive,
    day,
    week,
    done: newDay ? {} : done,
    weekly: newWeek ? { claimed: {} } : weekly,
    orders: newDay ? generateDailyOrders(day, Object.keys(prev.lv)) : prev.orders,
    ordersDay: newDay ? day : prev.ordersDay,
    seedListings,
    npcSeedOffers: newDay ? generateNpcSeedOffers(day) : prev.npcSeedOffers,
    seedShopDay: newDay ? day : prev.seedShopDay,
    exhibition: newDay
      ? {
          ...prev.exhibition,
          day,
          themeId: getDailyExhibitionTheme(day).id,
          enteredToday: false,
          lastEntries: generateExhibitionRivals(day, getDailyExhibitionTheme(day).id),
          lastRank: undefined,
        }
      : prev.exhibition,
  };

  const afkSummary =
    prev.afk.enabled && (autoWatered > 0 || autoHarvested > 0 || elapsedForAfk >= 0.5)
      ? {
          hoursElapsed: elapsedForAfk,
          autoWatered,
          autoHarvested,
          ticketsEarned,
        }
      : undefined;

  return { state: nextState, afkSummary };
}

export function advanceTick(prev: GameState, extraHours = 0): GameState {
  return advanceTickWithReport(prev, extraHours).state;
}

export function performGachaRolls(
  state: GameState,
  count: number,
  useFeaturedBanner: boolean
): { nextState: GameState; results: PullResult[] } {
  const featuredId = getFeaturedPlantId(state.day);
  let pityRare = state.pityRare;
  let pityEpic = state.pityEpic;
  let pityLeg = state.pityLeg;
  const lv = { ...state.lv };
  const dup = { ...state.dup };
  const shards = { ...(state.shards || {}) };
  let totalShardsEarned = state.stats.totalShardsEarned || 0;
  const results: PullResult[] = [];
  const maxTierIdx = TIERS.length - 1; // 6 (Vĩnh Hằng)

  for (let i = 0; i < count; i++) {
    pityRare++;
    pityEpic++;
    pityLeg++;

    let tier = 0;
    let r = Math.random() * 100;
    while (tier < maxTierIdx && (r -= TIERS[tier].rate) >= 0) {
      tier++;
    }

    let forcedPity = false;
    if (pityLeg >= 60) {
      tier = Math.max(tier, 4);
      forcedPity = true;
    } else if (pityEpic >= 30) {
      tier = Math.max(tier, 3);
      forcedPity = true;
    } else if (pityRare >= 10 || (count === 10 && i === 9 && !results.some((x) => !x.isShard && x.tier >= 2))) {
      tier = Math.max(tier, 2);
      forcedPity = true;
    }

    const pool = PLANT_IDS.filter((id) => PLANTS[id].tier === tier);
    const safePool = pool.length > 0 ? pool : PLANT_IDS;
    let chosenId = safePool[Math.floor(Math.random() * safePool.length)];

    const featured = useFeaturedBanner && PLANTS[featuredId]?.tier === tier;
    if (featured && Math.random() < 0.45) {
      chosenId = featuredId;
    }

    // 25% shard drop chance (never overrides pity guarantees!)
    const rollShard = !forcedPity && Math.random() * 100 < GACHA_SHARD_DROP_CHANCE;
    if (rollShard) {
      const gained = 1;
      const nextTotal = (shards[chosenId] || 0) + gained;
      shards[chosenId] = nextTotal;
      totalShardsEarned += gained;
      results.push({
        id: chosenId,
        isNew: false,
        tier,
        featured: chosenId === featuredId && useFeaturedBanner,
        isShard: true,
        shardCount: gained,
        shardTotal: nextTotal,
        ts: Date.now() + i,
      });
    } else {
      if (tier >= 2) pityRare = 0;
      if (tier >= 3) pityEpic = 0;
      if (tier >= 4) pityLeg = 0;

      const isNew = !lv[chosenId];
      if (isNew) {
        lv[chosenId] = [0, 0, 0, 0, 0, 0, 0, 0];
      } else {
        dup[chosenId] = (dup[chosenId] || 0) + 1;
      }

      results.push({
        id: chosenId,
        isNew,
        tier,
        featured: chosenId === featuredId && useFeaturedBanner,
        isShard: false,
        ts: Date.now() + i,
      });
    }
  }

  const nextState: GameState = {
    ...state,
    tk: state.tk - count,
    lv,
    dup,
    shards,
    pityRare,
    pityEpic,
    pityLeg,
    totalPulls: state.totalPulls + count,
    pullHistory: [...results.slice().reverse(), ...state.pullHistory].slice(0, 40),
    done: {
      ...state.done,
      rollCount: (state.done.rollCount || 0) + count,
    },
    weekly: {
      ...state.weekly,
      roll: (state.weekly.roll || 0) + count,
    },
    stats: {
      ...state.stats,
      totalTicketsSpent: state.stats.totalTicketsSpent + count,
      totalShardsEarned,
    },
  };

  return { nextState, results };
}

export function craftCardFromShards(
  state: GameState,
  plantId: string
): { nextState: GameState; isNew: boolean } | null {
  const count = state.shards?.[plantId] || 0;
  if (count < SHARDS_PER_CARD || !PLANTS[plantId]) return null;
  const lv = { ...state.lv };
  const dup = { ...state.dup };
  const isNew = !lv[plantId];
  if (isNew) lv[plantId] = [0, 0, 0, 0, 0, 0, 0, 0];
  else dup[plantId] = (dup[plantId] || 0) + 1;

  const shards = { ...(state.shards || {}), [plantId]: count - SHARDS_PER_CARD };
  const nextState: GameState = {
    ...state,
    lv,
    dup,
    shards,
    done: { ...state.done, shardCraftCount: (state.done.shardCraftCount || 0) + 1 },
    weekly: { ...state.weekly, shards: (state.weekly.shards || 0) + 1 },
    stats: {
      ...state.stats,
      totalShardsCrafted: (state.stats.totalShardsCrafted || 0) + 1,
    },
  };
  return { nextState, isNew };
}

export function performBreakthrough(
  state: GameState,
  plantId: string
): { nextState: GameState; newLevel: number; specialTrait: SpecialTraitDef } | null {
  if (!state.lv[plantId]) return null;
  const geneTotal = getGeneTotal(state, plantId);
  const curBt = getBreakthroughLevel(state, plantId);
  if (geneTotal < MAX_GENE_TOTAL || curBt >= MAX_BREAKTHROUGH) return null;
  const cost = BREAKTHROUGH_COSTS[curBt];
  if (!cost || !hasEnoughCost(state, cost)) return null;

  let next = state;
  for (const [k, qty] of Object.entries(cost)) {
    next = addResource(next, k as ResourceKey, -(qty || 0));
  }
  const newLevel = curBt + 1;
  const specialTrait =
    SPECIAL_TRAITS.find((tr) => tr.id === next.specialTraits?.[plantId]) ||
    pickSpecialTraitForSpecies(plantId);

  next = {
    ...next,
    breakthrough: { ...(next.breakthrough || {}), [plantId]: newLevel },
    specialTraits: { ...(next.specialTraits || {}), [plantId]: specialTrait.id },
    weekly: { ...next.weekly, breakthrough: (next.weekly.breakthrough || 0) + 1 },
    stats: {
      ...next.stats,
      totalBreakthrough: (next.stats.totalBreakthrough || 0) + 1,
    },
  };
  return { nextState: next, newLevel, specialTrait };
}

export function performEvolution(
  state: GameState,
  plantId: string
): { nextState: GameState; newStars: number } | null {
  if (!state.lv[plantId]) return null;
  if (getBreakthroughLevel(state, plantId) < MAX_BREAKTHROUGH) return null;
  const curEvo = getEvolutionStars(state, plantId);
  if (curEvo >= MAX_EVOLUTION) return null;
  const cost = EVOLUTION_COSTS[curEvo];
  if (!cost || !hasEnoughCost(state, cost)) return null;

  let next = state;
  for (const [k, qty] of Object.entries(cost)) {
    next = addResource(next, k as ResourceKey, -(qty || 0));
  }
  const newStars = curEvo + 1;
  next = {
    ...next,
    evolution: { ...(next.evolution || {}), [plantId]: newStars },
    weekly: { ...next.weekly, breakthrough: (next.weekly.breakthrough || 0) + 1 },
    stats: {
      ...next.stats,
      totalEvolution: (next.stats.totalEvolution || 0) + 1,
    },
  };
  return { nextState: next, newStars };
}

export function openMysteryBox(
  state: GameState,
  boxType: 'good_rare' | 'epic_plus'
): { nextState: GameState; result: PullResult } {
  const r = Math.random() * 100;
  let tier = boxType === 'good_rare' ? 1 : 3;
  if (boxType === 'good_rare') {
    tier = r < 55 ? 1 : r < 90 ? 2 : 3;
  } else {
    tier = r < 62 ? 3 : r < 89 ? 4 : r < 97 ? 5 : 6;
  }

  const tierPool = PLANT_IDS.filter((id) => PLANTS[id].tier === tier);
  const unownedPool = tierPool.filter((id) => !state.lv[id]);
  const pool = unownedPool.length > 0 && Math.random() < 0.7 ? unownedPool : tierPool;
  const chosenId = pool[Math.floor(Math.random() * pool.length)];

  const isNew = !state.lv[chosenId];
  const lv = { ...state.lv };
  const dup = { ...state.dup };
  if (isNew) lv[chosenId] = [0, 0, 0, 0, 0, 0, 0, 0];
  else dup[chosenId] = (dup[chosenId] || 0) + 1;

  const result: PullResult = { id: chosenId, isNew, tier, ts: Date.now() };
  const nextState: GameState = {
    ...state,
    lv,
    dup,
    pullHistory: [result, ...state.pullHistory].slice(0, 40),
  };
  return { nextState, result };
}

export function performCrossbreed(
  state: GameState,
  parentA: string,
  parentB: string,
  options?: {
    breederName?: string;
    parentASpecimenId?: string;
    parentBSpecimenId?: string;
    mutationItem?: MutationItemKey | null;
  }
): {
  nextState: GameState;
  resultId: string;
  isNew: boolean;
  isRecipe: boolean;
  bonusTraitUp?: number;
  recipeId?: string;
  specimen: PlantSpecimen;
  mutation: MutationKey;
} {
  const recipe = BREED_RECIPES.find(
    (rc) =>
      (rc.parentA === parentA && rc.parentB === parentB) ||
      (rc.parentA === parentB && rc.parentB === parentA)
  );

  const specA = options?.parentASpecimenId
    ? state.specimens.find((s) => s.id === options.parentASpecimenId)
    : undefined;
  const specB = options?.parentBSpecimenId
    ? state.specimens.find((s) => s.id === options.parentBSpecimenId)
    : undefined;

  const lvA = specA ? specA.traits : getTraitLevels(state, parentA);
  const lvB = specB ? specB.traits : getTraitLevels(state, parentB);
  const inheritGeneLv = Math.max(lvA[7], lvB[7]); // Bất tử di truyền
  const pollinator = getPollinatorBonus(state);

  let resultId: string;
  let isRecipe = false;
  let recipeId: string | undefined;

  if (recipe) {
    resultId = recipe.resultId;
    isRecipe = true;
    recipeId = recipe.id;
  } else {
    const avgTier = (PLANTS[parentA].tier + PLANTS[parentB].tier) / 2;
    const mutateChance = 0.25 + inheritGeneLv * 0.05 + pollinator.mutationPct / 200;
    const targetTier = Math.min(
      6,
      Math.max(0, Math.random() < mutateChance ? Math.ceil(avgTier + 0.6) : Math.round(avgTier))
    );
    const pool = PLANT_IDS.filter((id) => PLANTS[id].tier === targetTier);
    resultId = pool[Math.floor(Math.random() * pool.length)];
  }

  const lv = { ...state.lv };
  const dup = { ...state.dup };
  const isNew = !lv[resultId];
  if (isNew) {
    lv[resultId] = [0, 0, 0, 0, 0, 0, 0, 0];
  } else {
    dup[resultId] = (dup[resultId] || 0) + (isRecipe ? 2 : 1);
  }

  let bonusTraitUp: number | undefined;
  const inheritChance = Math.min(0.95, 0.35 + inheritGeneLv * 0.1 + pollinator.inheritPct / 100);
  const sharedStrong = [0, 1, 2, 3, 4, 5, 6, 7].filter(
    (idx) => lvA[idx] >= 2 && lvB[idx] >= 2 && lv[resultId][idx] < 5
  );
  if (sharedStrong.length > 0 && Math.random() < inheritChance) {
    const traitIdx = sharedStrong[Math.floor(Math.random() * sharedStrong.length)];
    const updated = [...lv[resultId]] as TraitLevels;
    updated[traitIdx] = Math.min(5, updated[traitIdx] + 1);
    lv[resultId] = updated;
    bonusTraitUp = traitIdx;
  }

  // Environmental & Item-triggered Mutation Roll
  const env = getMutationEnvironment(state.t);
  const usedItem = options?.mutationItem || null;
  let mutation: MutationKey = 'none';
  let envLabel = env.label;
  let nextMutItems = { ...createEmptyMutationItems(), ...(state.mutationItems || {}) };

  const itemChanceBonus = Math.min(30, pollinator.mutationPct);
  if (usedItem && (nextMutItems[usedItem] || 0) > 0) {
    nextMutItems[usedItem] = nextMutItems[usedItem] - 1;
    const targetMut: MutationKey =
      usedItem === 'moon_dust' ? 'luminous' : usedItem === 'crystal_dew' ? 'crystal' : 'ancient';
    const chance = Math.min(98, 72 + itemChanceBonus);
    envLabel = `${env.label} + ${RESOURCE_NAMES_FALLBACK[usedItem]}`;
    if (Math.random() * 100 < chance) {
      mutation = targetMut;
    } else if (env.naturalMutation !== 'none') {
      mutation = env.naturalMutation;
    }
  } else if (env.naturalMutation !== 'none') {
    const chance = Math.min(85, env.naturalChancePct + itemChanceBonus);
    if (Math.random() * 100 < chance) {
      mutation = env.naturalMutation;
    }
  } else if (specA?.mutation && specA.mutation !== 'none' && Math.random() * 100 < 28 + pollinator.mutationPct * 0.6) {
    mutation = specA.mutation;
  } else if (specB?.mutation && specB.mutation !== 'none' && Math.random() * 100 < 28 + pollinator.mutationPct * 0.6) {
    mutation = specB.mutation;
  }

  const generation = Math.max(specA?.generation || 0, specB?.generation || 0) + 1;
  const baseTraits: TraitLevels = [
    Math.min(5, Math.max(lv[resultId][0], Math.round((lvA[0] + lvB[0]) / 2))),
    Math.min(5, Math.max(lv[resultId][1], Math.round((lvA[1] + lvB[1]) / 2))),
    Math.min(5, Math.max(lv[resultId][2], Math.round((lvA[2] + lvB[2]) / 2))),
    Math.min(5, Math.max(lv[resultId][3], Math.round((lvA[3] + lvB[3]) / 2))),
    Math.min(5, Math.max(lv[resultId][4], Math.round((lvA[4] + lvB[4]) / 2))),
    Math.min(5, Math.max(lv[resultId][5], Math.round((lvA[5] + lvB[5]) / 2))),
    Math.min(5, Math.max(lv[resultId][6], Math.round((lvA[6] + lvB[6]) / 2))),
    Math.min(5, Math.max(lv[resultId][7], Math.round((lvA[7] + lvB[7]) / 2))),
  ];
  const avgDiff = baseTraits.reduce((s, v, idx) => s + Math.abs(v - lvA[idx]) + Math.abs(v - lvB[idx]), 0);
  const purityBase = isRecipe ? 82 : parentA === parentB ? 95 : 58;
  const purity = Math.max(30, Math.min(100, Math.round(purityBase + generation * 4 - avgDiff * 2)));
  const mutationRate = Math.max(
    5,
    Math.min(
      100,
      Math.round((mutation !== 'none' ? 58 : 14) + env.naturalChancePct * 0.6 + pollinator.mutationPct + (usedItem ? 22 : 0))
    )
  );
  const leafHue =
    specA && specA.leafHue !== 0 && Math.random() < 0.6
      ? specA.leafHue
      : specB && specB.leafHue !== 0 && Math.random() < 0.6
        ? specB.leafHue
        : 0;

  const specimen: PlantSpecimen = {
    id: `sp-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    speciesId: resultId,
    nickname: `${PLANTS[resultId].n} F${generation}`,
    generation,
    parentAId: specA?.id,
    parentBId: specB?.id,
    parentASpecies: parentA,
    parentBSpecies: parentB,
    breederName: (options?.breederName || 'Nhà làm vườn').slice(0, 40),
    mutation,
    leafHue,
    traits: baseTraits,
    purity,
    mutationRate,
    environment: envLabel,
    createdAt: Date.now(),
  };

  // Keep important specimens (legacy, listed, auction, mutated) prioritized inside 50-item cap
  const existingSpecs = state.specimens || [];
  const nextSpecimens = [specimen, ...existingSpecs].slice(0, 50);

  const discoveredRecipes =
    recipeId && !state.discoveredRecipes.includes(recipeId)
      ? [...state.discoveredRecipes, recipeId]
      : state.discoveredRecipes;

  const essGain = (isRecipe ? 15 : 5) + (mutation !== 'none' ? 12 : 0);

  const nextState: GameState = {
    ...state,
    coin: state.coin - 35,
    water: state.water - 2,
    essence: state.essence + essGain,
    lv,
    dup,
    mutationItems: nextMutItems,
    specimens: nextSpecimens,
    discoveredRecipes,
    breedHistory: [
      {
        parentA,
        parentB,
        resultId,
        isNew,
        isRecipe,
        ts: Date.now(),
        mutation,
        specimenId: specimen.id,
        environment: envLabel,
      },
      ...state.breedHistory,
    ].slice(0, 25),
    done: { ...state.done, breedCount: (state.done.breedCount || 0) + 1 },
    weekly: { ...state.weekly, breed: (state.weekly.breed || 0) + 1 },
    stats: {
      ...state.stats,
      totalBreed: state.stats.totalBreed + 1,
      totalEssenceEarned: state.stats.totalEssenceEarned + essGain,
    },
  };

  return { nextState, resultId, isNew, isRecipe, bonusTraitUp, recipeId, specimen, mutation };
}

const RESOURCE_NAMES_FALLBACK: Record<MutationItemKey, string> = {
  moon_dust: 'Bụi Trăng',
  crystal_dew: 'Tinh Thể Sương',
  ancient_compost: 'Phân Cổ Đại',
};

export function findRecipeForParents(a: string, b: string) {
  return BREED_RECIPES.find(
    (rc) => (rc.parentA === a && rc.parentB === b) || (rc.parentA === b && rc.parentB === a)
  );
}
