import {
  BREED_RECIPES,
  MATERIAL_KEYS,
  MATERIALS,
  NPC_NAMES,
  PLANT_IDS,
  PLANTS,
  STARTER_PLANTS,
  TIERS,
  WEATHER_INFO,
} from './data';
import type {
  GameState,
  MarketOrder,
  MaterialKey,
  PullResult,
  ResourceKey,
  WeatherKey,
} from './types';

export const SAVE_KEY = 'vuonmam3';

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

/** Deterministic daily hash */
export function seededIdx(seed: number, mod: number): number {
  return (Math.imul(seed + 17, 2654435761) >>> 11) % mod;
}

/** Daily featured plant (tier 4 or 5) with doubled rate inside its tier */
export function getFeaturedPlantId(day: number): string {
  const pool = PLANT_IDS.filter((id) => PLANTS[id].tier >= 4);
  return pool[seededIdx(day, pool.length)];
}

/** 3 crops in high demand today (+35% sell price + bonus ingredient) */
export function getDailyHotCrops(day: number): string[] {
  const picks: string[] = [];
  let cursor = day * 7 + 3;
  while (picks.length < 3) {
    const id = PLANT_IDS[seededIdx(cursor++, PLANT_IDS.length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

/** Generate 3 village NPC orders for the day */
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
      coin: Math.round(baseVal * (i === 0 ? 2.6 : 2.1) + 25 + tierMax * 15),
    };
    if (i === 0) {
      reward.water = 5;
      reward.co = 2;
      reward.xuong = 2;
      reward.chuoi = 2;
    } else if (i === 1) {
      reward.tk = 1;
      reward.essence = 10 + tierMax * 4;
    } else {
      reward.tk = 1;
      reward.water = 6;
      reward.essence = 15 + tierMax * 5;
    }

    orders.push({
      id: `ord-${day}-${i}`,
      npc,
      needs,
      reward,
      claimed: false,
    });
  }
  return orders;
}

export function createInitialState(): GameState {
  const t = localGameHour();
  const day = Math.floor(t / 24);
  const lv: Record<string, [number, number, number, number]> = {};
  STARTER_PLANTS.forEach((id) => {
    lv[id] = [0, 0, 0, 0];
  });
  return {
    version: 3,
    t,
    last: Date.now(),
    fast: false,
    water: 12,
    coin: 60,
    tk: 10,
    essence: 15,
    universal: 1,
    boost: 0,
    m: { co: 5, xuong: 5, chuoi: 5 },
    bags: [],
    plots: [
      { id: 'raumuong', growth: 3.2, health: 4.5, moist: 64, fed: 0 },
      null,
      null,
    ],
    done: {},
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

function normalizeLv(raw: unknown): [number, number, number, number] {
  if (Array.isArray(raw)) {
    return [
      Number(raw[0]) || 0,
      Number(raw[1]) || 0,
      Number(raw[2]) || 0,
      Number(raw[3]) || 0,
    ];
  }
  return [0, 0, 0, 0];
}

export function loadState(): GameState {
  const fallback = createInitialState();
  try {
    const rawV3 = localStorage.getItem(SAVE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<GameState>;
      if (parsed && Array.isArray(parsed.plots)) {
        const lv: Record<string, [number, number, number, number]> = {};
        if (parsed.lv) {
          for (const [k, val] of Object.entries(parsed.lv)) {
            if (PLANTS[k]) lv[k] = normalizeLv(val);
          }
        }
        STARTER_PLANTS.forEach((id) => {
          if (!lv[id]) lv[id] = [0, 0, 0, 0];
        });
        const state: GameState = {
          ...fallback,
          ...parsed,
          lv,
          m: {
            co: parsed.m?.co ?? 4,
            xuong: parsed.m?.xuong ?? 4,
            chuoi: parsed.m?.chuoi ?? 4,
          },
          done: parsed.done || {},
          got: parsed.got || {},
          dup: parsed.dup || {},
          inv: parsed.inv || {},
          bags: Array.isArray(parsed.bags) ? parsed.bags : [],
          pullHistory: Array.isArray(parsed.pullHistory) ? parsed.pullHistory : [],
          discoveredRecipes: Array.isArray(parsed.discoveredRecipes) ? parsed.discoveredRecipes : [],
          breedHistory: Array.isArray(parsed.breedHistory) ? parsed.breedHistory : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        };
        if (state.ordersDay !== state.day || state.orders.length === 0) {
          state.orders = generateDailyOrders(state.day, Object.keys(state.lv));
          state.ordersDay = state.day;
        }
        return state;
      }
    }

    // Migrate from vuonmam2 (original HTML prototype)
    const rawV2 = localStorage.getItem('vuonmam2');
    if (rawV2) {
      const old = JSON.parse(rawV2);
      if (old && Array.isArray(old.plots)) {
        const lv: Record<string, [number, number, number, number]> = {};
        STARTER_PLANTS.forEach((id) => {
          lv[id] = [0, 0, 0, 0];
        });
        if (old.lv) {
          for (const [k, v] of Object.entries(old.lv)) {
            if (PLANTS[k]) lv[k] = normalizeLv(v);
          }
        }
        const day = Math.floor((old.t || localGameHour()) / 24);
        return {
          ...fallback,
          t: old.t || fallback.t,
          last: old.last || Date.now(),
          fast: Boolean(old.fast),
          water: Number(old.water) || 8,
          coin: Number(old.coin) || 0,
          tk: Number(old.tk ?? 10),
          m: old.m || { co: 4, xuong: 4, chuoi: 4 },
          bags: Array.isArray(old.bags)
            ? old.bags.map((b: { r: Record<MaterialKey, number>; ready: number }, idx: number) => ({
                id: `mig-${idx}-${Date.now()}`,
                r: b.r,
                ready: b.ready,
              }))
            : [],
          plots: old.plots.map((p: { id: string; growth: number; health: number; moist: number; fed: number } | null) =>
            p && PLANTS[p.id] ? p : null
          ),
          done: old.done || {},
          day,
          got: old.got || {},
          lv,
          dup: old.dup || {},
          inv: old.inv || {},
          orders: generateDailyOrders(day, Object.keys(lv)),
          ordersDay: day,
        };
      }
    }

    // Migrate from original vuonmam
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
          if (!next.lv[o.pot.id]) next.lv[o.pot.id] = [0, 0, 0, 0];
        }
        return next;
      }
    }
  } catch {
    // Corrupted localStorage falls back gracefully
  }
  return fallback;
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

// Gene multipliers
export function getTraitLevels(state: GameState, plantId: string): [number, number, number, number] {
  return state.lv[plantId] || [0, 0, 0, 0];
}

export function getGrowthSpeed(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  const totalUpgrades = levels[0] + levels[1] + levels[2] + levels[3];
  // Dominant trait 0 adds +10%/lv, and every gene level on ANY trait adds +3%/lv!
  return 1 + 0.1 * levels[0] + 0.03 * totalUpgrades;
}

export function getDroughtResist(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return Math.max(0.35, 1 - 0.1 * levels[1]);
}

export function getHealthDecayMult(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return Math.max(0.3, 1 - 0.12 * levels[3]);
}

export function getSellPrice(state: GameState, plantId: string, hotCrops?: string[]): number {
  const def = PLANTS[plantId];
  if (!def) return 0;
  const levels = getTraitLevels(state, plantId);
  const base = TIERS[def.tier].basePrice * (1 + 0.18 * levels[2]);
  const hotMult = hotCrops && hotCrops.includes(plantId) ? 1.35 : 1;
  return Math.round(base * hotMult);
}

export function getExtraYieldChance(state: GameState, plantId: string): number {
  const levels = getTraitLevels(state, plantId);
  return Math.min(80, levels[2] * 12);
}

export function getUpgradeCost(currentLevel: number): number {
  return currentLevel + 1; // 1, 2, 3, 4, 5 duplicate cards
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
  };
}

export function formatRecipe(mix: Record<MaterialKey, number>): string {
  return MATERIAL_KEYS.filter((k) => mix[k] > 0)
    .map((k) => `${mix[k]} ${MATERIALS[k].name.toLowerCase()}`)
    .join(', ');
}

export function findMatchingPlants(mix: Record<MaterialKey, number>): string[] {
  return PLANT_IDS.filter((id) =>
    MATERIAL_KEYS.every((k) => PLANTS[id].mix[k] === mix[k])
  );
}

export function hasEnoughCost(state: GameState, cost: Partial<Record<ResourceKey, number>>): boolean {
  return Object.entries(cost).every(([k, qty]) => getResourceAmount(state, k as ResourceKey) >= (qty || 0));
}

/** Advances time, weather, moisture, growth, health, and daily reset */
export function advanceTick(prev: GameState, extraHours = 0): GameState {
  const now = Date.now();
  let dt = Math.max(0, (now - prev.last) / 36e5) * (prev.fast ? 1440 : 1) + extraHours;
  dt = Math.min(dt, 720);

  let t = prev.t;
  const plots = prev.plots.map((p) => (p ? { ...p } : null));

  let rem = dt;
  while (rem > 0) {
    const h = Math.min(1, rem);
    rem -= h;
    t += h;
    const w = getWeatherAt(t);
    const dryMult = WEATHER_INFO[w].dryMult;

    for (const p of plots) {
      if (!p || p.health <= 0) continue;
      const def = PLANTS[p.id];
      if (!def) continue;
      const resist = getDroughtResist(prev, p.id);
      const speed = getGrowthSpeed(prev, p.id);
      const decayMult = getHealthDecayMult(prev, p.id);

      p.moist = Math.max(
        0,
        Math.min(100, p.moist + (w === 'mua' ? 4 * h : (-def.water * 30 * dryMult * resist * h) / 24))
      );

      const ok = p.moist >= 30 && p.moist <= 90;
      const bad = p.moist < 15 || p.moist > 95;
      p.growth = Math.min(def.days, p.growth + (h / 24) * speed * (ok ? 1 : bad ? 0 : 0.4));
      if (p.growth < def.days) {
        p.health = Math.max(0, Math.min(5, p.health + (bad ? (-h / 12) * decayMult : ok ? h / 24 : 0)));
      }
    }
  }

  const day = Math.floor(t / 24);
  const newDay = day !== prev.day;

  return {
    ...prev,
    t,
    last: now,
    plots,
    day,
    done: newDay ? {} : prev.done,
    orders: newDay ? generateDailyOrders(day, Object.keys(prev.lv)) : prev.orders,
    ordersDay: newDay ? day : prev.ordersDay,
  };
}

/** Roll gacha with full 6-tier odds, pity guarantees, and daily rate-up spotlight */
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

    // Pity guarantees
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

    // Featured banner: double chance for today's spotlight plant within its tier
    const featured = useFeaturedBanner && PLANTS[featuredId]?.tier === tier;
    if (featured && Math.random() < 0.5) {
      chosenId = featuredId;
    }

    const isNew = !lv[chosenId];
    if (isNew) {
      lv[chosenId] = [0, 0, 0, 0];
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
  };

  return { nextState, results };
}

/** Open a mystery seed box from the Shop */
export function openMysteryBox(
  state: GameState,
  boxType: 'good_rare' | 'epic_plus'
): { nextState: GameState; result: PullResult } {
  const minTier = boxType === 'good_rare' ? 1 : 3;
  const maxTier = boxType === 'good_rare' ? 3 : 5;
  const r = Math.random() * 100;
  let tier = minTier;
  if (boxType === 'good_rare') {
    tier = r < 55 ? 1 : r < 90 ? 2 : 3;
  } else {
    tier = r < 68 ? 3 : r < 94 ? 4 : 5;
  }
  tier = Math.min(maxTier, Math.max(minTier, tier));

  const tierPool = PLANT_IDS.filter((id) => PLANTS[id].tier === tier);
  const unownedPool = tierPool.filter((id) => !state.lv[id]);
  const pool = unownedPool.length > 0 && Math.random() < 0.7 ? unownedPool : tierPool;
  const chosenId = pool[Math.floor(Math.random() * pool.length)];

  const isNew = !state.lv[chosenId];
  const lv = { ...state.lv };
  const dup = { ...state.dup };
  if (isNew) lv[chosenId] = [0, 0, 0, 0];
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

/** Perform crossbreeding in the Genetics Lab */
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

  let resultId: string;
  let isRecipe = false;
  let recipeId: string | undefined;

  if (recipe) {
    resultId = recipe.resultId;
    isRecipe = true;
    recipeId = recipe.id;
  } else {
    const avgTier = (PLANTS[parentA].tier + PLANTS[parentB].tier) / 2;
    const roll = Math.random();
    // 25% chance to mutate up one tier!
    const targetTier = Math.min(5, Math.max(0, roll < 0.25 ? Math.ceil(avgTier + 0.6) : Math.round(avgTier)));
    const pool = PLANT_IDS.filter((id) => PLANTS[id].tier === targetTier);
    resultId = pool[Math.floor(Math.random() * pool.length)];
  }

  const lv = { ...state.lv };
  const dup = { ...state.dup };
  const isNew = !lv[resultId];
  if (isNew) {
    lv[resultId] = [0, 0, 0, 0];
  } else {
    dup[resultId] = (dup[resultId] || 0) + (isRecipe ? 2 : 1);
  }

  // Mendelian bonus: if both parents share a trait >= 2, small chance child starts/gains +1 level
  let bonusTraitUp: number | undefined;
  const lvA = getTraitLevels(state, parentA);
  const lvB = getTraitLevels(state, parentB);
  const sharedStrong = [0, 1, 2, 3].filter((idx) => lvA[idx] >= 2 && lvB[idx] >= 2 && lv[resultId][idx] < 5);
  if (sharedStrong.length > 0 && Math.random() < 0.45) {
    const traitIdx = sharedStrong[Math.floor(Math.random() * sharedStrong.length)];
    const updated = [...lv[resultId]] as [number, number, number, number];
    updated[traitIdx] = Math.min(5, updated[traitIdx] + 1);
    lv[resultId] = updated;
    bonusTraitUp = traitIdx;
  }

  const discoveredRecipes =
    recipeId && !state.discoveredRecipes.includes(recipeId)
      ? [...state.discoveredRecipes, recipeId]
      : state.discoveredRecipes;

  const nextState: GameState = {
    ...state,
    coin: state.coin - 35,
    water: state.water - 2,
    essence: state.essence + (isRecipe ? 12 : 4),
    lv,
    dup,
    discoveredRecipes,
    breedHistory: [
      { parentA, parentB, resultId, isNew, isRecipe, ts: Date.now() },
      ...state.breedHistory,
    ].slice(0, 20),
    done: {
      ...state.done,
      breedCount: (state.done.breedCount || 0) + 1,
    },
  };

  return { nextState, resultId, isNew, isRecipe, bonusTraitUp, recipeId };
}

/** Find matching recipe for two parents (only used to show hints / discovered badge) */
export function findRecipeForParents(a: string, b: string) {
  return BREED_RECIPES.find(
    (rc) => (rc.parentA === a && rc.parentB === b) || (rc.parentA === b && rc.parentB === a)
  );
}
