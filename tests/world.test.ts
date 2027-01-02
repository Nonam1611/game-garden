import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompactSave } from '../src/game/compactSave';
import { HELPER_KEYS, PLANTS } from '../src/game/data';
import { getEnvironmentState } from '../src/game/ecosystem';
import { advanceTickWithReport, createInitialState, hydrateState } from '../src/game/engine';
import {
  HOME_REGION_ID,
  MASTERY_XP_PER_LEVEL,
  MAX_REGION_JOURNAL,
  REGION_DEFS,
  REGION_MISSIONS,
  REGION_ORDER,
  WORLD_SCHEMA_VERSION,
  appendJournalRecord,
  createInitialWorldState,
  ensureWorldState,
  evaluateRegionUnlock,
  getMasteryLevelFromXp,
  getPlantRegionalSuitability,
  getRegionExpandPlotCost,
  getRegionStatus,
  getRegionalEnvironmentState,
  getWorldOverview,
  recordRegionalProgress,
  switchActiveRegion,
  unlockRegion,
} from '../src/game/world';
import type { GameState, RegionKey, TraitLevels } from '../src/game/types';

function makeUnlockedGameState(): GameState {
  const s = createInitialState();
  s.coin = 2000;
  s.stats.totalHarvest = 50;
  s.stats.totalWater = 50;
  const lv: Record<string, TraitLevels> = {};
  for (const pid of Object.keys(PLANTS).slice(0, 20)) {
    lv[pid] = [1, 0, 0, 0, 0, 0, 0, 0];
  }
  s.lv = lv;
  if (s.eco?.living) {
    s.eco.living.biodiversityScore = 70;
  }
  return s;
}

// --- A. WORLD MAP & LOSSLESS SWITCHING ---

test('World Map định nghĩa đủ 5 vùng sinh thái và chỉ mở khóa sẵn vùng khởi đầu', () => {
  assert.equal(REGION_ORDER.length, 5);
  assert.equal(HOME_REGION_ID, 'dong_bang_phu_sa');

  const s = createInitialState();
  const overview = getWorldOverview(s);
  assert.equal(overview.length, 5);

  const home = overview.find((o) => o.def.regionId === HOME_REGION_ID);
  assert.ok(home);
  assert.equal(home.region.unlocked, true);
  assert.equal(home.isActive, true);
  assert.equal(home.def.maxPlots, 12);

  for (const o of overview) {
    if (o.def.regionId !== HOME_REGION_ID) {
      assert.equal(o.region.unlocked, false);
      assert.equal(o.status, 'locked');
      assert.equal(o.def.defaultPlots, 2);
      assert.equal(o.def.maxPlots, 6);
    }
  }
});

test('Không thể chuyển sang vùng chưa mở khóa và chuyển đổi vùng giữ nguyên toàn vẹn dữ liệu', () => {
  const s0 = makeUnlockedGameState();
  // Try switching to locked region -> unchanged
  const blocked = switchActiveRegion(s0, 'rung_nhiet_doi');
  assert.equal(blocked.eco?.world?.activeRegionId, HOME_REGION_ID);

  // Plant & water in Home Region
  s0.plots[0] = {
    id: 'raumuong',
    growth: 42,
    health: 4.5,
    moist: 77,
    fed: s0.t,
    threat: null,
  };
  if (s0.eco?.plotSoils['0']) {
    s0.eco.plotSoils['0'].soilType = 'alluvial';
    s0.eco.plotSoils['0'].moisture = 77;
  }

  // Unlock rainforest and switch
  const s1 = unlockRegion(s0, 'rung_nhiet_doi');
  assert.ok(s1);
  assert.equal(s1.coin, s0.coin - REGION_DEFS.rung_nhiet_doi.unlockRequirements.coinCost);

  const s2 = switchActiveRegion(s1, 'rung_nhiet_doi');
  assert.equal(s2.eco?.world?.activeRegionId, 'rung_nhiet_doi');
  assert.equal(s2.plots.length, 2);
  assert.equal(s2.plots[0], null);
  assert.equal(s2.eco?.plotSoils['0'].soilType, REGION_DEFS.rung_nhiet_doi.defaultSoil);

  // Plant a different crop in rainforest
  s2.plots[0] = {
    id: 'chuoi',
    growth: 18,
    health: 4.2,
    moist: 63,
    fed: s2.t,
    threat: null,
  };
  if (s2.eco?.plotSoils['0']) {
    s2.eco.plotSoils['0'].moisture = 63;
  }

  // Switch back to Home Region -> exact original crop & soil preserved
  const s3 = switchActiveRegion(s2, HOME_REGION_ID);
  assert.equal(s3.eco?.world?.activeRegionId, HOME_REGION_ID);
  assert.equal(s3.plots[0]?.id, 'raumuong');
  assert.equal(s3.plots[0]?.growth, 42);
  assert.equal(s3.plots[0]?.moist, 77);
  assert.equal(s3.eco?.plotSoils['0'].soilType, 'alluvial');

  // Switch back to rainforest -> exact rainforest crop preserved
  const s4 = switchActiveRegion(s3, 'rung_nhiet_doi');
  assert.equal(s4.plots[0]?.id, 'chuoi');
  assert.equal(s4.plots[0]?.growth, 18);
  assert.equal(s4.plots[0]?.moist, 63);
});

// --- B. REGIONAL CLIMATE & FOG REALISM ---

test('Khí hậu 5 vùng khác biệt trên cùng mốc thời gian và hoàn toàn tất định khi reload', () => {
  const t = 120;
  const envs = REGION_ORDER.map((rid) => getRegionalEnvironmentState(rid, t));

  // Reload determinism
  for (let i = 0; i < REGION_ORDER.length; i++) {
    const again = getRegionalEnvironmentState(REGION_ORDER[i], t);
    assert.deepEqual(again, envs[i]);
  }

  // Distinct climates: rainforest warmer/wetter than highland; arid drier than wetland
  const home = getRegionalEnvironmentState('dong_bang_phu_sa', t);
  const rain = getRegionalEnvironmentState('rung_nhiet_doi', t);
  const high = getRegionalEnvironmentState('cao_nguyen_suong_mu', t);
  const arid = getRegionalEnvironmentState('thung_lung_kho_han', t);

  assert.ok(high.currentTemperature < home.currentTemperature);
  assert.ok(rain.currentTemperature > high.currentTemperature);
  assert.ok(arid.humidity < rain.humidity);
  assert.ok(rain.evaporation !== arid.evaporation || rain.humidity !== arid.humidity);
});

test('Sương mù vùng cao đổi ánh sáng và độ ẩm không khí nhưng không cộng lượng mưa làm ướt đất', () => {
  const cp = REGION_DEFS.cao_nguyen_suong_mu.climateProfile;
  let foundFog = false;

  for (let t = 0; t < 24 * 28; t += 3) {
    const globalEnv = getEnvironmentState(t);
    const highEnv = getRegionalEnvironmentState('cao_nguyen_suong_mu', t);
    if (highEnv.weatherCondition === 'fog') {
      foundFog = true;
      const seasonMod = cp.seasonalModifiers[globalEnv.currentSeason.id];
      const expectedRain = Math.round(Math.max(0, globalEnv.rainfall * cp.rainfallMult * seasonMod.rainfallMult) * 10) / 10;
      // Fog must NOT inflate rainfall above the pure rainfall multiplier
      assert.equal(highEnv.rainfall, expectedRain);
      // Fog reduces sunlight and lifts air humidity compared to base offset
      assert.ok(highEnv.sunlight <= Math.max(0, globalEnv.sunlight + cp.sunlightOffset));
      assert.ok(highEnv.humidity >= Math.min(100, globalEnv.humidity + cp.humidityOffset));
      break;
    }
  }
  assert.equal(foundFog, true, 'Phải xuất hiện ít nhất một đợt sương mù tại Cao nguyên trong chu kỳ 28 ngày');
});

test('Hàm đánh giá cây bản địa hoạt động đúng trên danh mục 300 loài cây hiện tại', () => {
  const lotusWetland = getPlantRegionalSuitability('lotus', 'dam_lay_ho_nuoc');
  assert.equal(lotusWetland.isAquaticOrWetland, true);
  assert.equal(lotusWetland.isNative, true);

  const cactusArid = getPlantRegionalSuitability('cactus', 'thung_lung_kho_han');
  assert.equal(cactusArid.isNative, true);
  assert.equal(cactusArid.preferredRegion, 'thung_lung_kho_han');

  const roseHigh = getPlantRegionalSuitability('hoahong', 'cao_nguyen_suong_mu');
  assert.equal(roseHigh.isNative, true);
});

// --- C. MULTI-ZONE GARDEN & MIGRATION ---

test('Migration cũ không có world giữ nguyên toàn bộ 12 luống đất vùng khởi đầu và tổng tối đa 36 luống', () => {
  const legacy = createInitialState();
  // Simulate a full 12-plot pre-P3 save without eco.world
  legacy.plots = Array.from({ length: 12 }, (_, i) =>
    i === 5
      ? { id: 'cachua', growth: 66, health: 4.8, moist: 54, fed: legacy.t, threat: null }
      : null
  );
  if (legacy.eco) {
    delete legacy.eco.world;
  }

  const hydrated = hydrateState(legacy);
  assert.ok(hydrated.eco?.world);
  assert.equal(hydrated.eco.world.schemaVersion, WORLD_SCHEMA_VERSION);
  assert.equal(hydrated.eco.world.activeRegionId, HOME_REGION_ID);
  assert.equal(hydrated.plots.length, 12);
  assert.equal(hydrated.plots[5]?.id, 'cachua');
  assert.equal(hydrated.plots[5]?.growth, 66);

  const totalMaxPlots = REGION_ORDER.reduce((sum, rid) => sum + REGION_DEFS[rid].maxPlots, 0);
  assert.equal(totalMaxPlots, 36);

  // Expanding plot cost rises monotonically per region
  const c0 = getRegionExpandPlotCost('rung_nhiet_doi', 2);
  const c1 = getRegionExpandPlotCost('rung_nhiet_doi', 3);
  assert.ok(c1 > c0);
});

test('Đất của từng vùng độc lập và không bị rò rỉ sang vùng khác', () => {
  let s = makeUnlockedGameState();
  s = unlockRegion(s, 'thung_lung_kho_han')!;
  if (s.eco?.plotSoils['0']) {
    s.eco.plotSoils['0'].soilType = 'alluvial';
    s.eco.plotSoils['0'].nitrogen = 95;
  }

  const arid = switchActiveRegion(s, 'thung_lung_kho_han');
  assert.equal(arid.eco?.plotSoils['0'].soilType, 'sandy');
  assert.notEqual(arid.eco?.plotSoils['0'].nitrogen, 95);

  const backHome = switchActiveRegion(arid, HOME_REGION_ID);
  assert.equal(backHome.eco?.plotSoils['0'].soilType, 'alluvial');
  assert.equal(backHome.eco?.plotSoils['0'].nitrogen, 95);
});

// --- D. ECOSYSTEM ISOLATION ---

test('Living Ecosystem tách biệt theo vùng và không nhân đôi sinh vật hỗ trợ khi đổi vùng', () => {
  let s = makeUnlockedGameState();
  s.helpers = { ...s.helpers, ong_mat: 1, giun_dat: 1 };
  const helperCountBefore = HELPER_KEYS.reduce((sum, k) => sum + (s.helpers[k] || 0), 0);

  s = unlockRegion(s, 'dam_lay_ho_nuoc')!;
  if (s.eco?.living) {
    s.eco.living.biodiversityScore = 88;
    s.eco.living.habitats.pollinator_garden = {
      ...s.eco.living.habitats.pollinator_garden,
      level: 2,
    };
  }

  const wetland = switchActiveRegion(s, 'dam_lay_ho_nuoc');
  assert.equal(wetland.eco?.living?.gardenId, 'garden_dam_lay_ho_nuoc');
  assert.notEqual(wetland.eco?.living?.biodiversityScore, 88);
  assert.equal(wetland.eco?.living?.habitats.pollinator_garden.level, 0);

  // Shared helper ownership never duplicates on region switch
  const helperCountAfter = HELPER_KEYS.reduce((sum, k) => sum + (wetland.helpers[k] || 0), 0);
  assert.equal(helperCountAfter, helperCountBefore);

  const backHome = switchActiveRegion(wetland, HOME_REGION_ID);
  assert.equal(backHome.eco?.living?.biodiversityScore, 88);
  assert.equal(backHome.eco?.living?.habitats.pollinator_garden.level, 2);
});

// --- E. PROGRESSION, UNLOCKS, MISSIONS & JOURNAL ---

test('Mở khóa vùng đất hoàn toàn tất định, từ chối khi thiếu điều kiện và trừ đúng chi phí khi đạt', () => {
  const poor = createInitialState();
  poor.coin = 10;
  const check = evaluateRegionUnlock(poor, 'rung_nhiet_doi');
  assert.equal(check.canUnlock, false);
  assert.equal(unlockRegion(poor, 'rung_nhiet_doi'), null);

  const rich = makeUnlockedGameState();
  const coinBefore = rich.coin;
  const okCheck = evaluateRegionUnlock(rich, 'cao_nguyen_suong_mu');
  assert.equal(okCheck.canUnlock, true);

  const unlocked = unlockRegion(rich, 'cao_nguyen_suong_mu');
  assert.ok(unlocked);
  assert.equal(unlocked.eco?.world?.regions.cao_nguyen_suong_mu.unlocked, true);
  assert.equal(unlocked.coin, coinBefore - REGION_DEFS.cao_nguyen_suong_mu.unlockRequirements.coinCost);
  assert.equal(getRegionStatus(unlocked.eco!.world!.regions.cao_nguyen_suong_mu), 'unlocked');
});

test('Nhiệm vụ vùng, Mastery XP/Level và Sổ vùng đất cập nhật đúng và không ghi trùng bản ghi', () => {
  let world = createInitialWorldState(10);
  const homeId: RegionKey = HOME_REGION_ID;

  // 3 harvests complete first Home mission db_harvest_3
  for (let i = 0; i < 3; i++) {
    world = recordRegionalProgress(world, homeId, { harvested: true, adapted: i === 0, t: 10 + i });
  }
  const r = world.regions[homeId];
  assert.equal(r.totalRegionalHarvests, 3);
  assert.equal(r.adaptedHarvests, 1);
  assert.equal(r.missions.db_harvest_3.completed, true);
  assert.equal(r.missions.db_harvest_3.progress, 3);
  assert.equal(getRegionStatus(r), 'developing');

  // Mastery level progression checks
  assert.equal(getMasteryLevelFromXp(0), 1);
  assert.equal(getMasteryLevelFromXp(MASTERY_XP_PER_LEVEL[1]), 2);
  assert.equal(getMasteryLevelFromXp(MASTERY_XP_PER_LEVEL[4]), 5);

  // Journal deduplicates identical title/kind entries and caps length
  let region = r;
  region = appendJournalRecord(region, {
    regionId: homeId,
    timestamp: 15,
    kind: 'habitat',
    title: 'Trùng lặp test',
    detail: 'Lần 1',
  });
  const lenAfterFirst = region.journal.length;
  region = appendJournalRecord(region, {
    regionId: homeId,
    timestamp: 16,
    kind: 'habitat',
    title: 'Trùng lặp test',
    detail: 'Lần 2',
  });
  assert.equal(region.journal.length, lenAfterFirst);

  for (let i = 0; i < 30; i++) {
    region = appendJournalRecord(region, {
      regionId: homeId,
      timestamp: 20 + i,
      kind: 'mission',
      title: `Ghi chú ${i}`,
      detail: 'Test cap',
    });
  }
  assert.ok(region.journal.length <= MAX_REGION_JOURNAL);
  assert.equal(REGION_MISSIONS[homeId].length, 3);
});

// --- F. MULTI-REGION AFK SIMULATION ---

test('advanceTickWithReport mô phỏng đồng thời vùng active và vùng phụ đã mở khóa mà không double-sim', () => {
  let s = makeUnlockedGameState();
  s = unlockRegion(s, 'rung_nhiet_doi')!;
  // Plant in active Home Region
  s.plots[0] = {
    id: 'raumuong',
    growth: 0.2,
    health: 4.5,
    moist: 75,
    fed: s.t,
    threat: null,
  };
  // Switch to rainforest, plant there, then switch back to Home
  s = switchActiveRegion(s, 'rung_nhiet_doi');
  s.plots[0] = {
    id: 'chuoi',
    growth: 0.2,
    health: 4.5,
    moist: 80,
    fed: s.t,
    threat: null,
  };
  s = switchActiveRegion(s, HOME_REGION_ID);
  s.last = Date.now();

  const t0 = s.t;
  const start = performance.now();
  const res = advanceTickWithReport(s, 6); // 6 in-game hours
  const elapsedMs = performance.now() - start;

  assert.ok(elapsedMs < 200, `Multi-region AFK tick phải nhanh (<200ms), thực tế ${elapsedMs.toFixed(1)}ms`);
  assert.ok(Math.abs(res.state.t - (t0 + 6)) < 0.05);

  // Active region progressed
  assert.ok((res.state.plots[0]?.growth ?? 0) > 0.2);

  // Inactive unlocked region also progressed via its own lastSimulationTime
  const rainState = res.state.eco?.world?.regions.rung_nhiet_doi;
  assert.ok(rainState?.garden);
  assert.equal(rainState.lastSimulationTime, res.state.t);
  assert.ok((rainState.garden.plots[0]?.growth ?? 0) > 0.2);

  // Locked regions stay uninitialized (no phantom simulation)
  assert.equal(res.state.eco?.world?.regions.cao_nguyen_suong_mu.garden, undefined);

  // Calling advanceTickWithReport with 0 extra hours right after does not double-simulate
  const rainGrowthAfter = rainState.garden.plots[0]?.growth ?? 0;
  const resZero = advanceTickWithReport({ ...res.state, last: Date.now() }, 0);
  const rainGrowthZero = resZero.state.eco?.world?.regions.rung_nhiet_doi.garden?.plots[0]?.growth ?? 0;
  assert.ok(Math.abs(rainGrowthZero - rainGrowthAfter) < 1e-4);
});

// --- G. COMPACT SAVE & FIRESTORE LIMITS ---

test('buildCompactSave giữ <= 100 khóa cấp cao, cắt gọn journal/logs và không chứa undefined', () => {
  let s = makeUnlockedGameState();
  s = unlockRegion(s, 'rung_nhiet_doi')!;
  s = unlockRegion(s, 'cao_nguyen_suong_mu')!;

  // Fill journal entries past compact limit
  const world = ensureWorldState(s);
  let homeR = world.regions[HOME_REGION_ID];
  for (let i = 0; i < 18; i++) {
    homeR = appendJournalRecord(homeR, {
      regionId: HOME_REGION_ID,
      timestamp: i,
      kind: 'mission',
      title: `Entry ${i}`,
      detail: 'Detail',
    });
  }
  world.regions[HOME_REGION_ID] = homeR;
  s.eco!.world = world;

  const compact = buildCompactSave(s);
  const topLevelKeys = Object.keys(compact);
  assert.ok(topLevelKeys.length <= 100, `Top-level key count ${topLevelKeys.length} phải <= 100`);

  const json = JSON.stringify(compact);
  assert.ok(json.length > 0);
  assert.equal(json.includes('undefined'), false);

  const compactEco = compact.eco as NonNullable<GameState['eco']>;
  const compactJournal = compactEco.world?.regions[HOME_REGION_ID].journal ?? [];
  assert.ok(compactJournal.length <= 8, `Compact journal (${compactJournal.length}) phải <= 8`);
});
