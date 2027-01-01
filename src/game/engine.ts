import {
  BREED_RECIPES,
  HELPERS,
  HELPER_KEYS,
  MATERIAL_KEYS,
  MATERIALS,
  NPC_NAMES,
  PLANT_IDS,
  PLANTS,
  STARTER_PLANTS,
  THREATS,
  THREAT_KEYS,
  TIERS,
  WEATHER_INFO,
} from './data.ts';
import type {
  AfkSummary,
  GameState,
  HelperKey,
  LifetimeStats,
  MarketOrder,
  MaterialKey,
  PullResult,
  ResourceKey,
  ThreatKey,
  TraitLevels,
  WeatherKey,
} from './types';

export const SAVE_KEY = 'vuonmam4';

export function localGameHour(): number {
  return (Date.now() - new Date().getTimezoneOffset() * 6e4) / 36e5;
}

export function getWeatherAt(t: number): WeatherKey {
  const keys: WeatherKey[] = ['nang', 'nang', 'may', 'mua', 'gat', 'may', 'nang', 'mua'];
  const idx = (Math.imul(Math.floor(t / 6), 2654435761) >>> 13) % keys.length;
  return keys[idx];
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
    } else if (i === 1) {
      reward.tk = 1;
      reward.essence = 12 + tierMax * 5;
    } else {
      reward.tk = 1;
      reward.water = 7;
      reward.essence = 18 + tierMax * 6;
    }

    orders.push({ id: `ord-${day}-${i}`, npc, needs, reward, claimed: false });
  }
  return orders;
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
    ech_xanh: 0,
    cu_meo: 0,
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
    stats: createEmptyStats(),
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

  const merged: GameState = {
    ...fallback,
    ...raw,
    version: 4,
    lv,
    m: {
      co: raw.m?.co ?? 5,
      xuong: raw.m?.xuong ?? 5,
      chuoi: raw.m?.chuoi ?? 5,
    },
    done: raw.done || {},
    weekly: raw.weekly ? { ...raw.weekly, claimed: raw.weekly.claimed || {} } : { claimed: {} },
    stats: { ...createEmptyStats(), ...(raw.stats || {}) },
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
  };

  if (merged.ordersDay !== merged.day || merged.orders.length === 0) {
    merged.orders = generateDailyOrders(merged.day, Object.keys(merged.lv));
    merged.ordersDay = merged.day;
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

export function getGrowthSpeed(state: GameState, plantId: string, weather?: WeatherKey): number {
  const levels = getTraitLevels(state, plantId);
  const totalUpgrades = levels.reduce((a, b) => a + b, 0);
  const sunBonus = weather === 'nang' || weather === 'may' ? 0.1 * levels[2] : 0;
  return 1 + 0.1 * levels[0] + sunBonus + 0.025 * totalUpgrades;
}

export function getFertilizerBonusMult(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return 1 + 0.15 * levels[2];
}

export function getGoldenHarvestChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return levels[3] * 10;
}

export function getDroughtResist(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return Math.max(0.35, 1 - 0.1 * levels[4]);
}

export function getHealthDecayMult(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return Math.max(0.28, 1 - 0.12 * levels[5]);
}

export function getBonusTicketChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return levels[5] * 6;
}

export function getMoistureEfficiency(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return 1 + 0.12 * levels[6];
}

export function getSellPrice(state: GameState, plantId: string, hotCrops?: string[]): number {
  const def = PLANTS[plantId];
  if (!def) return 0;
  const levels = getTraitLevels(state, plantId);
  const base = TIERS[def.tier].basePrice * (1 + 0.18 * levels[1]);
  const hotMult = hotCrops && hotCrops.includes(plantId) ? 1.35 : 1;
  return Math.round(base * hotMult);
}

export function getExtraYieldChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return Math.min(80, levels[1] * 10);
}

export function getUpgradeCost(currentLevel: number): number {
  return currentLevel + 1;
}

export function getResourceAmount(state: GameState, key: ResourceKey): number {
  if (key in MATERIALS) return state.m[key as MaterialKey] || 0;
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
  const helperGrowthMult = getHelperGrowthMult(prev);
  const helperMoistMult = getHelperMoistSaveMult(prev);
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

      const resist = getDroughtResist(prev, p.id);
      const speed = getGrowthSpeed(prev, p.id, w) * helperGrowthMult;
      const decayMult = getHealthDecayMult(prev, p.id);
      const moistEff = getMoistureEfficiency(prev, p.id);

      p.moist = Math.max(
        0,
        Math.min(
          100,
          p.moist +
            (w === 'mua'
              ? 4 * moistEff * h
              : (-def.water * 30 * dryMult * resist * helperMoistMult * h) / 24)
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
  const results: PullResult[] = [];

  for (let i = 0; i < count; i++) {
    pityRare++;
    pityEpic++;
    pityLeg++;

    let tier = 0;
    let r = Math.random() * 100;
    while (tier < 5 && (r -= TIERS[tier].rate) >= 0) {
      tier++;
    }

    if (pityLeg >= 60) {
      tier = Math.max(tier, 4);
    } else if (pityEpic >= 30) {
      tier = Math.max(tier, 3);
    } else if (pityRare >= 10 || (count === 10 && i === 9 && !results.some((x) => x.tier >= 2))) {
      tier = Math.max(tier, 2);
    }

    if (tier >= 2) pityRare = 0;
    if (tier >= 3) pityEpic = 0;
    if (tier >= 4) pityLeg = 0;

    const pool = PLANT_IDS.filter((id) => PLANTS[id].tier === tier);
    let chosenId = pool[Math.floor(Math.random() * pool.length)];

    const featured = useFeaturedBanner && PLANTS[featuredId]?.tier === tier;
    if (featured && Math.random() < 0.5) {
      chosenId = featuredId;
    }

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
      ts: Date.now() + i,
    });
  }

  const nextState: GameState = {
    ...state,
    tk: state.tk - count,
    lv,
    dup,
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
    },
  };

  return { nextState, results };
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
    tier = r < 68 ? 3 : r < 94 ? 4 : 5;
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
  parentB: string
): {
  nextState: GameState;
  resultId: string;
  isNew: boolean;
  isRecipe: boolean;
  bonusTraitUp?: number;
  recipeId?: string;
} {
  const recipe = BREED_RECIPES.find(
    (rc) =>
      (rc.parentA === parentA && rc.parentB === parentB) ||
      (rc.parentA === parentB && rc.parentB === parentA)
  );

  const lvA = getTraitLevels(state, parentA);
  const lvB = getTraitLevels(state, parentB);
  const inheritGeneLv = Math.max(lvA[7], lvB[7]); // Bất tử di truyền

  let resultId: string;
  let isRecipe = false;
  let recipeId: string | undefined;

  if (recipe) {
    resultId = recipe.resultId;
    isRecipe = true;
    recipeId = recipe.id;
  } else {
    const avgTier = (PLANTS[parentA].tier + PLANTS[parentB].tier) / 2;
    const mutateChance = 0.25 + inheritGeneLv * 0.05;
    const targetTier = Math.min(
      5,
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
  const inheritChance = Math.min(0.9, 0.35 + inheritGeneLv * 0.1);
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

  const discoveredRecipes =
    recipeId && !state.discoveredRecipes.includes(recipeId)
      ? [...state.discoveredRecipes, recipeId]
      : state.discoveredRecipes;

  const essGain = isRecipe ? 15 : 5;

  const nextState: GameState = {
    ...state,
    coin: state.coin - 35,
    water: state.water - 2,
    essence: state.essence + essGain,
    lv,
    dup,
    discoveredRecipes,
    breedHistory: [
      { parentA, parentB, resultId, isNew, isRecipe, ts: Date.now() },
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

  return { nextState, resultId, isNew, isRecipe, bonusTraitUp, recipeId };
}

export function findRecipeForParents(a: string, b: string) {
  return BREED_RECIPES.find(
    (rc) => (rc.parentA === a && rc.parentB === b) || (rc.parentA === b && rc.parentB === a)
  );
}
