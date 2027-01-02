import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompactSave } from '../src/game/compactSave';
import { PLANT_IDS } from '../src/game/data';
import {
  DEFAULT_ECOSYSTEM_CONFIG,
  SOIL_TYPES,
  SOIL_TYPE_KEYS,
  SPECIAL_FERTILIZER_SOIL_EFFECTS,
  appendSimulationLog,
  applyCropRotationBonus,
  applyFertilizerToSoil,
  applyHarvestSoilEffect,
  applySoilNutrientStep,
  calculateSoilFertility,
  createPlotSoilState,
  evaluateCompatibility,
  getClimateForecast24h,
  getEnvironmentState,
  getPlantEnvironmentProfile,
  getSeasonAt,
  stepWaterBalance,
} from '../src/game/ecosystem';
import { advanceTickWithReport, createInitialState, hydrateState } from '../src/game/engine';

// --- SEASON & CLIMATE TESTS ---

test('chu kỳ 4 mùa: 28 ngày/năm, 7 ngày/mùa, quay vòng sang năm 2', () => {
  assert.equal(getSeasonAt(0).id, 'spring');
  assert.equal(getSeasonAt(0).dayInYear, 1);
  assert.equal(getSeasonAt(6 * 24 + 5).id, 'spring');
  assert.equal(getSeasonAt(6 * 24 + 5).dayInSeason, 7);

  assert.equal(getSeasonAt(7 * 24).id, 'summer');
  assert.equal(getSeasonAt(7 * 24).dayInYear, 8);
  assert.equal(getSeasonAt(13 * 24 + 23).id, 'summer');

  assert.equal(getSeasonAt(14 * 24).id, 'autumn');
  assert.equal(getSeasonAt(20 * 24).id, 'autumn');

  assert.equal(getSeasonAt(21 * 24).id, 'winter');
  assert.equal(getSeasonAt(27 * 24 + 12).id, 'winter');
  assert.equal(getSeasonAt(27 * 24 + 12).yearNumber, 1);

  const year2Day1 = getSeasonAt(28 * 24);
  assert.equal(year2Day1.id, 'spring');
  assert.equal(year2Day1.yearNumber, 2);
  assert.equal(year2Day1.dayInYear, 1);
});

test('thời tiết và khí hậu tất định (ổn định khi tải lại) và tương tác giữa mùa hạ / mùa đông', () => {
  const t = 10 * 24 + 14;
  const e1 = getEnvironmentState(t);
  const e2 = getEnvironmentState(t);
  assert.deepEqual(e1, e2);

  const f1 = getClimateForecast24h(t);
  const f2 = getClimateForecast24h(t);
  assert.equal(f1.length, 4);
  assert.deepEqual(f1, f2);

  let sumTemp = 0;
  let winTemp = 0;
  let sumEvap = 0;
  let winEvap = 0;
  for (let d = 0; d < 7; d++) {
    const se = getEnvironmentState((7 + d) * 24 + 14);
    const we = getEnvironmentState((21 + d) * 24 + 14);
    sumTemp += se.currentTemperature;
    winTemp += we.currentTemperature;
    sumEvap += se.evaporation;
    winEvap += we.evaporation;
  }
  assert.ok(sumTemp / 7 > winTemp / 7, 'mùa hạ phải ấm hơn mùa đông');
  assert.ok(sumEvap / 7 > winEvap / 7, 'mùa hạ phải bốc hơi mạnh hơn mùa đông');
});

// --- SOIL TESTS ---

test('5 loại đất có đặc tính vật lý khác nhau và fertility là chỉ số tổng hợp', () => {
  assert.equal(SOIL_TYPE_KEYS.length, 5);
  assert.ok(SOIL_TYPES.sandy.drainageRate > SOIL_TYPES.clay.drainageRate);
  assert.ok(SOIL_TYPES.clay.waterRetention > SOIL_TYPES.sandy.waterRetention);
  assert.ok(SOIL_TYPES.humus.baseOrganicMatter > SOIL_TYPES.sandy.baseOrganicMatter);

  const lowOM = calculateSoilFertility({
    soilType: 'sandy',
    nitrogen: 100,
    phosphorus: 100,
    potassium: 100,
    organicMatter: 10,
    pH: 4.0,
    drainageEfficiency: 40,
  });
  assert.ok(lowOM > 0 && lowOM <= 100);
  const balanced = calculateSoilFertility({
    soilType: 'humus',
    nitrogen: 75,
    phosphorus: 75,
    potassium: 75,
    organicMatter: 85,
    pH: 6.5,
    drainageEfficiency: 80,
  });
  assert.ok(balanced > lowOM, 'đất hữu cơ cân bằng phải màu mỡ hơn đất nghèo mùn pH lệch dù NPK=100');
});

test('bón phân cập nhật NPK/OM/pH/fertility và cảnh báo quá liều > 90', () => {
  const soil = createPlotSoilState(0, 'loam', 60, 0);
  const highN = { ...soil, nitrogen: 85, phosphorus: 85, potassium: 85 };
  const res = applyFertilizerToSoil(highN, SPECIAL_FERTILIZER_SOIL_EFFECTS.chem_fast, 0);
  assert.equal(res.nextSoil.nitrogen, 100);
  assert.ok(res.warnings.length >= 3, 'phải cảnh báo khi N/P/K vượt 90');
  assert.ok(res.nextSoil.pH >= 3.5 && res.nextSoil.pH <= 9.5);
  assert.ok(res.nextSoil.organicMatter < highN.organicMatter);

  const bio = applyFertilizerToSoil({ ...soil, pH: 5.0 }, SPECIAL_FERTILIZER_SOIL_EFFECTS.bio_shield, 1);
  assert.ok(bio.nextSoil.pH > 5.0, 'phân sinh học phải đệm pH về gần 6.5');
  assert.ok(bio.nextSoil.organicMatter > soil.organicMatter);
});

test('đất giảm dinh dưỡng nhẹ khi trồng, hồi phục khi để trống, và có thưởng luân canh', () => {
  const initial = createPlotSoilState(0, 'loam', 60, 0);
  const depleted = applySoilNutrientStep(initial, 'cachua', 24, 0);
  assert.ok(depleted.nitrogen < initial.nitrogen);
  assert.ok(depleted.nitrogen > initial.nitrogen - 10, 'không được cạn kiệt đất quá gắt trong 1 ngày');
  assert.ok(depleted.organicMatter >= 5);

  const rested = applySoilNutrientStep(depleted, null, 48, 0);
  assert.ok(rested.nitrogen > depleted.nitrogen, 'đất trống phải tự hồi phục nhẹ');
  assert.ok(rested.organicMatter > depleted.organicMatter);
  assert.equal(rested.waterlogHours, 0);

  const afterHarvest = applyHarvestSoilEffect(initial, 'cachua');
  assert.equal(afterHarvest.lastPlantId, 'cachua');
  assert.equal(afterHarvest.harvestCount, 1);

  const rotated = applyCropRotationBonus(afterHarvest, 'raumuong');
  assert.ok(rotated.nitrogen > afterHarvest.nitrogen);
  assert.equal(rotated.consecutiveSameCrop, 0);
});

// --- WATER BALANCE & AUTO-WATER TESTS ---

test('cân bằng nước: đất cát thoát nhanh hơn đất sét, mưa làm tăng ẩm, nắng nóng làm giảm ẩm', () => {
  const sandy = createPlotSoilState(0, 'sandy', 95, 0);
  const clay = createPlotSoilState(1, 'clay', 95, 0);
  const sunnyDry = {
    ...getEnvironmentState(10 * 24 + 14),
    rainfall: 0,
    evaporation: 4.5,
  };
  const sOut = stepWaterBalance({
    soil: sandy,
    env: sunnyDry,
    plantProfile: null,
    hours: 2,
    baseWaterFactor: 1,
    droughtResistMult: 1,
    helperMoistMult: 1,
    compatMoistMult: 1,
    moistureEff: 1,
  });
  const cOut = stepWaterBalance({
    soil: clay,
    env: sunnyDry,
    plantProfile: null,
    hours: 2,
    baseWaterFactor: 1,
    droughtResistMult: 1,
    helperMoistMult: 1,
    compatMoistMult: 1,
    moistureEff: 1,
  });
  assert.ok(sOut.drainageLoss > cOut.drainageLoss, 'đất cát phải thoát nước nhanh hơn đất sét');
  assert.ok(sOut.nextMoisture < cOut.nextMoisture, 'đất cát phải khô nhanh hơn đất sét');

  const rainy = {
    ...getEnvironmentState(10 * 24 + 14),
    rainfall: 5.2,
    evaporation: 0.2,
  };
  const rOut = stepWaterBalance({
    soil: createPlotSoilState(2, 'loam', 40, 0),
    env: rainy,
    plantProfile: null,
    hours: 2,
    baseWaterFactor: 1,
    droughtResistMult: 1,
    helperMoistMult: 1,
    compatMoistMult: 1,
    moistureEff: 1,
  });
  assert.ok(rOut.nextMoisture > 40, 'mưa phải làm tăng độ ẩm đất');
  assert.ok(rOut.rainfallInput > 0);
});

test('tưới tự động thông minh: hysteresis < 30% bắt đầu -> > 90% dừng, bỏ qua khi mưa lớn, không âm nước', () => {
  const s = createInitialState();
  s.afk = { ...s.afk, enabled: true, autoWater: true };
  s.water = 20;
  let dryT = 0;
  let heavyRainT = -1;
  for (let h = 0; h < 200; h++) {
    const r = getEnvironmentState(h).rainfall;
    if (dryT === 0 && r === 0) dryT = h;
    if (heavyRainT === -1 && r >= 3.5) heavyRainT = h;
  }
  s.t = dryT;
  s.eco = { ...s.eco!, migrationGraceUntil: 0 };
  s.plots[0] = { id: 'cachua', growth: 0.5, health: 5, moist: 22, fed: dryT };
  s.eco.plotSoils['0'] = createPlotSoilState(0, 'loam', 22, dryT);

  const afterDry = advanceTickWithReport(s, 1);
  assert.ok(afterDry.state.plots[0]!.moist > 90, 'phải tưới đầy > 90% khi xuống dưới 30%');
  assert.ok(afterDry.state.water < 20, 'phải tiêu hao nước từ kho');
  assert.ok((afterDry.state.eco?.waterConsumedToday || 0) > 0, 'phải cộng nước tiêu thụ trong ngày');
  assert.ok((afterDry.state.eco?.waterConsumedTotal || 0) > 0, 'phải cộng tổng nước tiêu thụ');

  // At 55% moisture (between 30% and 90%) it must NOT start auto-watering
  const mid = { ...afterDry.state };
  const waterBefore = mid.water;
  mid.plots = [...mid.plots];
  mid.plots[0] = { ...mid.plots[0]!, moist: 55 };
  mid.eco = {
    ...mid.eco!,
    plotSoils: { ...mid.eco!.plotSoils, '0': { ...mid.eco!.plotSoils['0'], moisture: 55 } },
  };
  const afterMid = advanceTickWithReport(mid, 1);
  assert.equal(afterMid.state.water, waterBefore, 'giữa 30%–90% không được kích hoạt tưới tự động');

  // Heavy rain skip when moisture >= 30% even if autoWaterActive was true
  if (heavyRainT >= 0) {
    const rainState = {
      ...mid,
      t: heavyRainT,
      autoWaterActive: { '0': true },
      water: 15,
    };
    rainState.plots = [...rainState.plots];
    rainState.plots[0] = { ...rainState.plots[0]!, moist: 45, fed: heavyRainT };
    rainState.eco = {
      ...rainState.eco!,
      plotSoils: { ...rainState.eco!.plotSoils, '0': { ...rainState.eco!.plotSoils['0'], moisture: 45 } },
    };
    const afterRain = advanceTickWithReport(rainState, 1);
    assert.equal(afterRain.state.water, 15, 'mưa lớn + đủ ẩm tối thiểu không được tưới lãng phí');
  }

  // With 0 water in tank, it must not go negative
  const emptyTank = { ...mid, water: 0 };
  emptyTank.plots = [...emptyTank.plots];
  emptyTank.plots[0] = { ...emptyTank.plots[0]!, moist: 10 };
  emptyTank.eco = {
    ...emptyTank.eco!,
    plotSoils: { ...emptyTank.eco!.plotSoils, '0': { ...emptyTank.eco!.plotSoils['0'], moisture: 10 } },
  };
  const afterEmpty = advanceTickWithReport(emptyTank, 1);
  assert.equal(afterEmpty.state.water, 0);
});

test('cảnh báo úng rễ tôn trọng thời gian ân hạn migration 48 giờ', () => {
  const legacy = {
    ...createInitialState(),
    eco: undefined,
    t: 100,
    plots: [{ id: 'cachua', growth: 1.5, health: 5, moist: 100, fed: 100 }],
  };
  const migrated = hydrateState(legacy);
  assert.ok(migrated.eco, 'hydrateState phải khởi tạo eco');
  assert.equal(migrated.plots[0]?.moist, 100, 'giữ nguyên độ ẩm 100% cũ');
  assert.equal(migrated.plots[0]?.id, 'cachua');
  assert.equal(migrated.plots[0]?.growth, 1.5);
  assert.equal(migrated.eco!.plotSoils['0'].soilType, 'loam');
  assert.equal(migrated.eco!.migrationGraceUntil, 100 + DEFAULT_ECOSYSTEM_CONFIG.migrationGraceHours);

  const graceState = {
    ...migrated,
    eco: {
      ...migrated.eco!,
      plotSoils: {
        ...migrated.eco!.plotSoils,
        '0': { ...createPlotSoilState(0, 'clay', 100, 100), waterlogHours: 10 },
      },
    },
  };
  const res = advanceTickWithReport(graceState, 4);
  assert.ok(!res.state.plots[0]?.threat || res.state.plots[0].threat.id !== 'thoi_re');
});

// --- COMPATIBILITY TESTS ---

test('tất cả 300 loài cây có hồ sơ môi trường hợp lệ và loài lạ có profile mặc định an toàn', () => {
  assert.equal(PLANT_IDS.length, 300);
  const env = getEnvironmentState(24);
  const soil = createPlotSoilState(0, 'loam', 60, 24);

  for (const id of PLANT_IDS) {
    const profile = getPlantEnvironmentProfile(id);
    assert.ok(profile.optimalPH >= 3.5 && profile.optimalPH <= 9.5);
    assert.ok(profile.optimalMoistureMin < profile.optimalMoistureMax);

    const report = evaluateCompatibility(id, env, soil);
    assert.ok(report.score >= 0 && report.score <= 100);
    assert.ok(
      report.growthMultiplier >= DEFAULT_ECOSYSTEM_CONFIG.minEnvGrowthMult &&
        report.growthMultiplier <= DEFAULT_ECOSYSTEM_CONFIG.maxEnvGrowthMult,
      `${id} growthMultiplier ${report.growthMultiplier} nằm ngoài giới hạn`
    );
    assert.ok(report.recommendations.length > 0);
  }

  const unknown = getPlantEnvironmentProfile('loai_khong_ton_tai');
  assert.equal(unknown.isDefaultProfile, true);
  assert.equal(unknown.preferredSoil, 'loam');
});

// --- AFK BATCH CATCH-UP & REGRESSION TESTS ---

test('AFK catch-up 12 ô đất hoạt động giữ dữ liệu hợp lệ và giới hạn log', () => {
  const s = createInitialState();
  s.plots = Array.from({ length: 12 }, (_, idx) => ({
    id: PLANT_IDS[idx % PLANT_IDS.length],
    growth: 0.2,
    health: 5,
    moist: 65,
    fed: s.t,
  }));
  s.eco = {
    ...s.eco!,
    migrationGraceUntil: 0,
    plotSoils: Object.fromEntries(
      Array.from({ length: 12 }, (_, idx) => [
        String(idx),
        createPlotSoilState(idx, SOIL_TYPE_KEYS[idx % SOIL_TYPE_KEYS.length], 65, s.t),
      ])
    ),
  };

  const t0 = Date.now();
  const res = advanceTickWithReport(s, 120);
  const elapsedMs = Date.now() - t0;
  assert.ok(elapsedMs < 2000, `AFK batch quá chậm: ${elapsedMs}ms`);

  for (let i = 0; i < 12; i++) {
    const soil = res.state.eco!.plotSoils[String(i)];
    assert.ok(soil.moisture >= 0 && soil.moisture <= 100);
    assert.ok(soil.pH >= 3.5 && soil.pH <= 9.5);
    assert.ok(soil.nitrogen >= 0 && soil.phosphorus >= 0 && soil.potassium >= 0);
    assert.ok(soil.fertility >= 0 && soil.fertility <= 100);
  }

  let eco = res.state.eco!;
  for (let i = 0; i < 40; i++) {
    eco = appendSimulationLog(eco, {
      plotId: 'plot-0',
      timestamp: i,
      previousState: { moisture: 50, fertility: 70, n: 60, p: 60, k: 60, pH: 6.5 },
      updatedState: { moisture: 65, fertility: 72, n: 60, p: 60, k: 60, pH: 6.5 },
      appliedModifiers: ['auto_water'],
      triggeredEvents: [`Log ${i}`],
    });
  }
  assert.ok(eco.logs.length <= 24);
  const compact = buildCompactSave({ ...res.state, eco }) as { eco?: { logs?: unknown[] } };
  assert.ok((compact.eco?.logs?.length ?? 0) <= 12);
});
