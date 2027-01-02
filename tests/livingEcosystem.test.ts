import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompactSave } from '../src/game/compactSave';
import { HELPER_KEYS, PLANTS, PLANT_IDS } from '../src/game/data';
import { createPlotSoilState, getEnvironmentState } from '../src/game/ecosystem';
import { advanceTickWithReport, createInitialState, getThreatCounterCount, hydrateState } from '../src/game/engine';
import {
  DEFAULT_LIVING_CONFIG,
  DISEASE_THREAT_KEYS,
  HABITAT_DEFS,
  HABITAT_KEYS,
  HELPER_ECO_PROFILES,
  PEST_THREAT_KEYS,
  THREAT_CATEGORIES,
  buildOrUpgradeHabitat,
  calculateBiodiversityReport,
  computeHelperActivity,
  createInitialLivingState,
  doesPlantNeedPollination,
  ensureLivingEcosystemState,
  evaluateBiologicalInteractions,
  getFloweringStage,
  getGroundedThreatCounters,
  isPlotCovered,
  stepPlotPollination,
  stepPlotPressures,
} from '../src/game/livingEcosystem';

function findHour(predicate: (env: ReturnType<typeof getEnvironmentState>) => boolean): number {
  for (let h = 0; h < 24 * 28; h++) {
    if (predicate(getEnvironmentState(h))) return h;
  }
  return 12;
}

// --- A. BIOLOGICAL INTERACTION & DAY/NIGHT TESTS ---

test('7 sinh vật hỗ trợ có vai trò sinh thái riêng biệt và không chữa nấm bệnh vô lý', () => {
  assert.equal(HELPER_KEYS.length, 7);
  for (const hk of HELPER_KEYS) {
    assert.ok(HELPER_ECO_PROFILES[hk]);
    assert.ok(HELPER_ECO_PROFILES[hk].ecologicalContribution.length > 0);
  }

  // Strict Pest vs Disease separation
  assert.equal(PEST_THREAT_KEYS.length, 3);
  assert.equal(DISEASE_THREAT_KEYS.length, 3);
  for (const k of PEST_THREAT_KEYS) assert.equal(THREAT_CATEGORIES[k], 'pest');
  for (const k of DISEASE_THREAT_KEYS) assert.equal(THREAT_CATEGORIES[k], 'disease');

  // Bee must focus on pollination, NOT fungal dao_on
  assert.ok(!getGroundedThreatCounters('dao_on').includes('ong_mat'));
  // Frog must control insect pests, NOT root rot thoi_re
  assert.ok(!getGroundedThreatCounters('thoi_re').includes('ech_xanh'));
  assert.ok(getGroundedThreatCounters('sau_la').includes('ech_xanh'));
  assert.ok(getGroundedThreatCounters('rep_sap').includes('bo_rua'));
  assert.ok(getGroundedThreatCounters('bo_tri').includes('chim_se'));
  assert.ok(getGroundedThreatCounters('thoi_re').includes('giun_dat'));

  const s = createInitialState();
  s.helpers.ong_mat = 4;
  assert.equal(getThreatCounterCount(s, 'dao_on'), 0);
});

test('hoạt động sinh vật tuân theo chu kỳ ngày đêm và thời tiết mưa lớn', () => {
  const baseEnv = {
    ...getEnvironmentState(12),
    isNight: false,
    isStorm: false,
    rainfall: 0,
    currentTemperature: 25,
    sunlight: 85,
  };
  const nightEnv = { ...baseEnv, isNight: true, sunlight: 5 };
  const rainEnv = { ...baseEnv, rainfall: 5.2, isStorm: true, sunlight: 20 };
  const habitats = createInitialLivingState([], 12).habitats;

  const beeDay = computeHelperActivity('ong_mat', baseEnv, habitats);
  const beeNight = computeHelperActivity('ong_mat', nightEnv, habitats);
  const beeRain = computeHelperActivity('ong_mat', rainEnv, habitats);
  assert.ok(beeDay.factor > beeNight.factor, 'ong mật phải hoạt động mạnh ban ngày hơn ban đêm');
  assert.ok(beeDay.factor > beeRain.factor, 'mưa lớn phải làm giảm hoạt động ong mật');
  assert.equal(beeNight.status, 'resting');

  const owlDay = computeHelperActivity('cu_meo', baseEnv, habitats);
  const owlNight = computeHelperActivity('cu_meo', nightEnv, habitats);
  assert.ok(owlNight.factor > owlDay.factor, 'cú mèo phải hoạt động mạnh ban đêm hơn ban ngày');
  assert.equal(owlDay.status, 'resting');

  const wormDry = computeHelperActivity('giun_dat', baseEnv, habitats, 10);
  const wormRich = computeHelperActivity('giun_dat', baseEnv, habitats, 75);
  assert.ok(wormRich.factor > wormDry.factor, 'giun đất cần đất giàu chất hữu cơ');
});

test('evaluateBiologicalInteractions tạo tương tác hợp lệ cho các sinh vật đang sở hữu', () => {
  const s = createInitialState();
  s.t = findHour((e) => !e.isNight && e.rainfall === 0 && e.currentTemperature >= 20);
  s.helpers.ong_mat = 2;
  s.helpers.bo_rua = 2;
  s.helpers.giun_dat = 2;
  const env = getEnvironmentState(s.t);
  const living = ensureLivingEcosystemState(s);
  const interactions = evaluateBiologicalInteractions(s, env, living);
  assert.ok(interactions.some((i) => i.helperId === 'ong_mat' && i.interactionType === 'pollination'));
  assert.ok(interactions.some((i) => i.helperId === 'bo_rua' && i.interactionType === 'pest_control'));
  assert.ok(interactions.some((i) => i.helperId === 'giun_dat' && i.interactionType === 'soil_improvement'));
});

// --- B. POLLINATION SYSTEM TESTS ---

test('thụ phấn chỉ tăng sản lượng cho loài cần thụ phấn và đi qua các giai đoạn sinh học', () => {
  assert.equal(doesPlantNeedPollination('cachua'), true);
  assert.equal(doesPlantNeedPollination('raumuong'), false);

  const def = PLANTS.cachua;
  assert.equal(getFloweringStage('cachua', 0.1 * def.days, def.days), 'vegetative');
  assert.equal(getFloweringStage('cachua', 0.35 * def.days, def.days), 'budding');
  assert.equal(getFloweringStage('cachua', 0.55 * def.days, def.days), 'flowering');
  assert.equal(getFloweringStage('cachua', 0.7 * def.days, def.days, 50), 'pollination');
  assert.equal(getFloweringStage('cachua', 0.9 * def.days, def.days, 50), 'fruiting');
  assert.equal(getFloweringStage('cachua', def.days, def.days, 50), 'harvest_ready');

  const dayT = findHour((e) => !e.isNight && e.rainfall === 0 && e.sunlight >= 50);
  const env = getEnvironmentState(dayT);
  const basePoll = {
    plotId: 'plot-0',
    needsPollination: true,
    floweringStage: 'flowering' as const,
    pollinationIndex: 10,
    pollinationActivity: 0,
    fruitSetModifier: 1,
    yieldBonusPct: 0,
    lastPollinationTime: dayT,
  };
  const pollinated = stepPlotPollination({
    plot: { id: 'cachua', growth: 0.55 * def.days, health: 5, moist: 60, fed: dayT },
    prev: basePoll,
    env,
    bees: 3,
    butterflies: 2,
    beeActivity: 1,
    butterflyActivity: 1,
    floweringPlotCount: 3,
    pollinatorGardenLevel: 2,
    envCompatScore: 85,
    eventBloomBonus: 0,
    hours: 4,
    t: dayT,
  });
  assert.ok(pollinated.pollinationIndex > 10);
  assert.ok(pollinated.yieldBonusPct > 0 && pollinated.yieldBonusPct <= DEFAULT_LIVING_CONFIG.maxPollinationBonusPct);

  const leafy = stepPlotPollination({
    plot: { id: 'raumuong', growth: 0.55 * PLANTS.raumuong.days, health: 5, moist: 60, fed: dayT },
    prev: basePoll,
    env,
    bees: 4,
    butterflies: 4,
    beeActivity: 1,
    butterflyActivity: 1,
    floweringPlotCount: 3,
    pollinatorGardenLevel: 5,
    envCompatScore: 100,
    eventBloomBonus: 0.2,
    hours: 4,
    t: dayT,
  });
  assert.equal(leafy.needsPollination, false);
  assert.equal(leafy.yieldBonusPct, 0);
  assert.equal(leafy.pollinationIndex, 0);
});

// --- C. HABITAT & COVERAGE ZONE TESTS ---

test('4 sinh cảnh hỗ trợ đúng loài, có phạm vi hoạt động và mở rộng toàn vườn từ cấp 3', () => {
  assert.equal(HABITAT_KEYS.length, 4);
  let living = createInitialLivingState([null, null, null, null, null, null, null, null], 0);
  assert.equal(living.habitats.pollinator_garden.level, 0);
  assert.equal(isPlotCovered(0, 'zone_a'), true);
  assert.equal(isPlotCovered(7, 'zone_a'), false);
  assert.equal(isPlotCovered(7, 'zone_b'), true);

  // Build to level 1 -> zone_a only
  let up = buildOrUpgradeHabitat(living, 'pollinator_garden');
  living = up.nextLiving;
  assert.equal(living.habitats.pollinator_garden.level, 1);
  assert.equal(living.habitats.pollinator_garden.coverageGroup, 'zone_a');
  assert.ok(living.habitats.pollinator_garden.attractionRating > 0);

  // Upgrade to level 3 -> expands to 'all'
  living = buildOrUpgradeHabitat(living, 'pollinator_garden').nextLiving;
  up = buildOrUpgradeHabitat(living, 'pollinator_garden');
  living = up.nextLiving;
  assert.equal(living.habitats.pollinator_garden.level, 3);
  assert.equal(living.habitats.pollinator_garden.coverageGroup, 'all');

  // Cannot exceed maxLevel
  for (let i = 0; i < 6; i++) {
    living = buildOrUpgradeHabitat(living, 'pollinator_garden').nextLiving;
  }
  assert.equal(living.habitats.pollinator_garden.level, HABITAT_DEFS.pollinator_garden.maxLevel);
});

// --- D. ECOLOGICAL BALANCE & PRESSURE SEPARATION TESTS ---

test('Pest Pressure và Disease Pressure tách biệt, không âm, không bị xóa sạch về 0 bởi helper', () => {
  const dayT = findHour((e) => !e.isNight && e.rainfall === 0);
  const env = getEnvironmentState(dayT);
  const living = createInitialLivingState([], dayT);
  const fullHelpers = {
    giun_dat: 5,
    chim_se: 4,
    bo_rua: 4,
    ong_mat: 4,
    buom_phan: 4,
    ech_xanh: 3,
    cu_meo: 2,
  };
  const act = Object.fromEntries(
    HELPER_KEYS.map((k) => [k, { factor: 1, status: 'active' as const, reason: 'ok', habitatBonusPct: 20 }])
  ) as Record<typeof HELPER_KEYS[number], ReturnType<typeof computeHelperActivity>>;

  const waterloggedClay = createPlotSoilState(0, 'clay', 99, dayT);
  const wetResult = stepPlotPressures({
    plot: { id: 'cachua', growth: 2, health: 2, moist: 99, fed: dayT },
    soil: waterloggedClay,
    env: { ...env, humidity: 94 },
    prevPest: 15,
    prevDisease: 20,
    activePlotCount: 6,
    helperCounts: fullHelpers,
    helperActivities: act,
    habitats: living.habitats,
    plotIdx: 0,
    eventPestMult: 1,
    eventRecoveryMult: 1,
    inMigrationGrace: false,
    hours: 12,
  });
  assert.ok(wetResult.pestPressure > 0 && wetResult.pestPressure <= 100, 'pest pressure không được về 0 vĩnh viễn hay âm');
  assert.ok(wetResult.diseasePressure > 20, 'đất úng nước kéo dài + cây yếu phải làm tăng Disease Pressure');
});

// --- E. BIODIVERSITY INDEX TESTS ---

test('Biodiversity Score nằm trong 0–100 và phản ánh cân bằng chứ không chỉ số lượng cây', () => {
  const s = createInitialState();
  s.plots = Array.from({ length: 8 }, (_, idx) => ({
    id: PLANT_IDS[idx],
    growth: 1,
    health: 5,
    moist: 60,
    fed: s.t,
  }));
  const stressedLiving = {
    ...ensureLivingEcosystemState(s),
    pestPressure: 90,
    diseasePressure: 85,
  };
  const stressedBio = calculateBiodiversityReport(s, stressedLiving);
  assert.ok(stressedBio.score >= 0 && stressedBio.score <= 100);

  s.helpers = {
    giun_dat: 3,
    chim_se: 2,
    bo_rua: 2,
    ong_mat: 3,
    buom_phan: 2,
    ech_xanh: 2,
    cu_meo: 1,
  };
  let balancedLiving = {
    ...stressedLiving,
    pestPressure: 12,
    diseasePressure: 10,
  };
  for (const hk of HABITAT_KEYS) {
    balancedLiving = buildOrUpgradeHabitat(balancedLiving, hk).nextLiving;
    balancedLiving = buildOrUpgradeHabitat(balancedLiving, hk).nextLiving;
  }
  const balancedBio = calculateBiodiversityReport(s, balancedLiving);
  assert.ok(balancedBio.score > stressedBio.score, 'vườn cân bằng nhiều sinh cảnh phải có điểm đa dạng cao hơn vườn mất cân bằng');
  assert.ok(balancedBio.score <= 100);
});

// --- F. MIGRATION, AFK & PERFORMANCE TESTS ---

test('migrate save cũ giữ nguyên toàn bộ helper & cây trồng và không vượt 100 khóa Firestore', () => {
  const legacy = {
    ...createInitialState(),
    helpers: { giun_dat: 3, chim_se: 2, bo_rua: 2, ong_mat: 2, buom_phan: 1, ech_xanh: 1, cu_meo: 1 },
    eco: undefined,
  };
  const migrated = hydrateState(legacy);
  assert.ok(migrated.eco?.living, 'phải tự khởi tạo eco.living khi tải save cũ');
  assert.equal(migrated.helpers.ong_mat, 2, 'không được xóa helper người chơi đang sở hữu');
  assert.equal(migrated.helpers.giun_dat, 3);

  const save = buildCompactSave(migrated);
  assert.ok(Object.keys(save).length <= 100);
});

test('mô phỏng 12 luống đất + 7 nhóm helper + 4 sinh cảnh trong AFK catch-up nhanh và ổn định', () => {
  const s = createInitialState();
  s.plots = Array.from({ length: 12 }, (_, idx) => ({
    id: PLANT_IDS[idx],
    growth: 0.5,
    health: 5,
    moist: 60,
    fed: s.t,
  }));
  s.helpers = { giun_dat: 5, chim_se: 4, bo_rua: 4, ong_mat: 4, buom_phan: 4, ech_xanh: 3, cu_meo: 2 };
  let living = createInitialLivingState(s.plots, s.t);
  for (const hk of HABITAT_KEYS) {
    living = buildOrUpgradeHabitat(living, hk).nextLiving;
    living = buildOrUpgradeHabitat(living, hk).nextLiving;
  }
  s.eco = { ...s.eco!, living, migrationGraceUntil: 0 };

  const t0 = Date.now();
  const res = advanceTickWithReport(s, 96); // 4 days AFK
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 2000, `AFK P2 quá chậm: ${elapsed}ms`);

  const outLiving = res.state.eco!.living!;
  assert.ok(outLiving.biodiversityScore >= 0 && outLiving.biodiversityScore <= 100);
  assert.ok(outLiving.pestPressure >= 0 && outLiving.pestPressure <= 100);
  assert.ok(outLiving.diseasePressure >= 0 && outLiving.diseasePressure <= 100);
  assert.ok(outLiving.activeEvents.length <= DEFAULT_LIVING_CONFIG.maxActiveEvents);
  assert.ok(outLiving.logs.length <= 20);
  assert.ok(outLiving.eventHistory.length <= 16);
});
