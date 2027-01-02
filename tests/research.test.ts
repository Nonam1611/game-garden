import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompactSave } from '../src/game/compactSave';
import { PLANT_IDS } from '../src/game/data';
import { createInitialState, hydrateState } from '../src/game/engine';
import {
  CELL_ORGANELLES,
  KNOWLEDGE_ARTICLES,
  MICROSCOPE_SLIDES,
  PLANT_HORMONES,
  PLANT_ORGANS,
  PLANT_TISSUES,
  RESEARCH_BRANCH_ORDER,
} from '../src/game/researchData';
import {
  EXPERIMENT_TEMPLATES,
  computePlantResearchStatus,
  ensureResearchState,
  getPlantGrowthStages,
  getPlantScientificProfile,
  getResearchLevelFromXp,
  getResearchOverview,
  recordArticleDiscovered,
  recordExperimentRun,
  recordSpeciesResearch,
  runExperiment,
  runLimitingFactorSweep,
  simulateHormonePhenomenon,
  simulatePhotosynthesis,
  simulateRespiration,
  simulateTranspiration,
  simulateWaterMineralUptake,
} from '../src/game/research';
import type { GameState } from '../src/game/types';

// --- A. ANATOMY, CELL, TISSUE & TAXONOMIC ACCURACY ---

test('Cấu trúc giải phẫu, mô, tế bào, tiêu bản và 5 nhánh kiến thức đầy đủ', () => {
  assert.equal(RESEARCH_BRANCH_ORDER.length, 5);
  assert.equal(PLANT_ORGANS.length, 6);
  assert.equal(CELL_ORGANELLES.length, 10);
  assert.equal(PLANT_TISSUES.length, 11);
  assert.equal(MICROSCOPE_SLIDES.length, 6);
  assert.equal(PLANT_HORMONES.length, 5);
  assert.ok(KNOWLEDGE_ARTICLES.length >= 15);

  // Every tissue belongs to one of the 4 valid groups
  const groups = new Set(PLANT_TISSUES.map((t) => t.group));
  assert.deepEqual([...groups].sort(), ['dermal', 'ground', 'meristematic', 'vascular']);

  // Every knowledge article has source metadata and valid prerequisites
  const ids = new Set(KNOWLEDGE_ARTICLES.map((a) => a.articleId));
  for (const a of KNOWLEDGE_ARTICLES) {
    assert.ok(a.sourceMeta.sourceName.length > 0);
    for (const pid of a.prerequisiteIds) {
      assert.ok(ids.has(pid), `Missing prerequisite ${pid}`);
    }
  }
});

test('Không gán hoa hoặc tên khoa học giả cho nấm và loài chưa xác minh', () => {
  const tomato = getPlantScientificProfile('cachua');
  assert.equal(tomato.scientificName, 'Solanum lycopersicum');
  assert.equal(tomato.hasTrueFlowers, true);
  assert.equal(tomato.verificationStatus, 'verified');

  const mushroom = getPlantScientificProfile('mushroom');
  assert.equal(mushroom.hasTrueFlowers, false);
  assert.equal(mushroom.scientificName, null);
  const mushStages = getPlantGrowthStages('mushroom', 0.5);
  assert.ok(!mushStages.some((s) => s.id === 'flowering'));

  // All 300 species resolve cleanly without crashing or fabricating unverified Latin names
  assert.ok(PLANT_IDS.length >= 300);
  for (const pid of PLANT_IDS) {
    const prof = getPlantScientificProfile(pid);
    assert.ok(prof.commonName.length > 0);
    if (prof.verificationStatus === 'unverified') {
      assert.equal(prof.scientificName, null);
      assert.equal(prof.family, null);
    }
  }
});

// --- B. PHYSIOLOGY SIMULATORS ---

test('Quang hợp tuân theo đáp ứng có giới hạn, không tuyến tính vô hạn và chỉ rõ yếu tố giới hạn', () => {
  const dark = simulatePhotosynthesis({ light: 0, co2: 400, temperature: 25, water: 80, chlorophyll: 90, nutrients: 80 });
  assert.equal(dark.rate, 0);

  const lowLight = simulatePhotosynthesis({ light: 15, co2: 400, temperature: 25, water: 80, chlorophyll: 90, nutrients: 80 });
  const midLight = simulatePhotosynthesis({ light: 50, co2: 400, temperature: 25, water: 80, chlorophyll: 90, nutrients: 80 });
  const maxLight = simulatePhotosynthesis({ light: 100, co2: 400, temperature: 25, water: 80, chlorophyll: 90, nutrients: 80 });

  assert.ok(midLight.rate > lowLight.rate);
  assert.ok(maxLight.rate >= midLight.rate);
  // Diminishing returns (saturation): gain from 50->100 < gain from 15->50
  assert.ok(maxLight.rate - midLight.rate < midLight.rate - lowLight.rate);

  const dry = simulatePhotosynthesis({ light: 90, co2: 400, temperature: 25, water: 10, chlorophyll: 90, nutrients: 80 });
  assert.equal(dry.limitingFactor, 'Nước khả dụng');
  assert.ok(dry.rate < maxLight.rate);

  const sweep = runLimitingFactorSweep({ light: 60, co2: 420, temperature: 25, water: 70, chlorophyll: 85, nutrients: 75 }, 'light');
  assert.ok(sweep.length >= 6);
});

test('Thoát hơi nước tách biệt ẩm không khí và ẩm đất; hô hấp tách biệt quang hợp', () => {
  const dryAirWetSoil = simulateTranspiration({ airTemp: 28, airHumidity: 25, windSpeed: 10, light: 80, stomatalConductance: 90, soilMoisture: 75 });
  const humidAirWetSoil = simulateTranspiration({ airTemp: 28, airHumidity: 90, windSpeed: 10, light: 80, stomatalConductance: 90, soilMoisture: 75 });
  assert.ok(dryAirWetSoil.rate > humidAirWetSoil.rate);

  const drySoil = simulateTranspiration({ airTemp: 28, airHumidity: 30, windSpeed: 10, light: 80, stomatalConductance: 90, soilMoisture: 10 });
  assert.ok(drySoil.stomatalAperture < dryAirWetSoil.stomatalAperture);
  assert.equal(drySoil.balanceStatus, 'water_stress');

  // Soil pH locks up phosphorus in very acidic soil
  const goodPh = simulateWaterMineralUptake({ soilType: 'loam', soilMoisture: 60, soilPh: 6.5, nitrogen: 80, phosphorus: 80, potassium: 80, rootHealth: 90 });
  const acidPh = simulateWaterMineralUptake({ soilType: 'loam', soilMoisture: 60, soilPh: 4.3, nitrogen: 80, phosphorus: 80, potassium: 80, rootHealth: 90 });
  assert.ok(acidPh.effectiveUptake.p < goodPh.effectiveUptake.p);

  // Respiration continues in darkness (net carbon negative when photosynthesis = 0)
  const nightResp = simulateRespiration({ glucose: 75, oxygen: 90, temperature: 26, photosynthesisRate: 0 });
  assert.ok(nightResp.atpProduction > 0);
  assert.ok(nightResp.netCarbonBalance < 0);

  // Hormone simulation valid outputs
  const photo = simulateHormonePhenomenon('phototropism', 80);
  assert.ok(photo.angleDeg > 0 && photo.responsePct > 0);
});

// --- C. DETERMINISTIC EXPERIMENTS & ZERO LIVE-STATE MUTATION ---

test('6 thí nghiệm mẫu chạy tất định và KHÔNG làm thay đổi cây, đất hay kho đồ thật', () => {
  const s = createInitialState();
  const snapPlots = JSON.stringify(s.plots);
  const snapSoils = JSON.stringify(s.eco?.plotSoils);
  const snapInv = JSON.stringify(s.inv);

  assert.equal(EXPERIMENT_TEMPLATES.length, 6);
  for (const tpl of EXPERIMENT_TEMPLATES) {
    const r1 = runExperiment(tpl.id, {}, 'cachua', s);
    const r2 = runExperiment(tpl.id, {}, 'cachua', s);
    assert.deepEqual(r1.points, r2.points);
    assert.equal(r1.randomSeed, r2.randomSeed);
    assert.equal(r1.isSimulation, true);
    assert.ok(r1.points.length >= 5);
  }

  // Live game state untouched
  assert.equal(JSON.stringify(s.plots), snapPlots);
  assert.equal(JSON.stringify(s.eco?.plotSoils), snapSoils);
  assert.equal(JSON.stringify(s.inv), snapInv);
});

// --- D. PROGRESSION, PREREQUISITES, MIGRATION & FIRESTORE LIMITS ---

test('Tiến trình kiến thức tôn trọng điều kiện tiên quyết và theo dõi hoàn tất loài cây', () => {
  const s = createInitialState();
  let r = ensureResearchState(s);

  // Cannot unlock ana_stem_leaf before ana_root
  const blocked = recordArticleDiscovered(r, 'ana_stem_leaf', s.t);
  assert.equal(blocked.discoveredArticles.length, 0);

  // Unlock prerequisite first
  r = recordArticleDiscovered(r, 'ana_root', s.t);
  assert.equal(r.discoveredArticles.length, 1);
  r = recordArticleDiscovered(r, 'ana_stem_leaf', s.t);
  assert.equal(r.discoveredArticles.length, 2);
  assert.ok(getResearchLevelFromXp(r.researchXp) >= 1);

  // Duplicate discovery does not double-grant XP
  const xpBeforeDup = r.researchXp;
  r = recordArticleDiscovered(r, 'ana_root', s.t);
  assert.equal(r.researchXp, xpBeforeDup);

  // Species completion progression
  r = recordSpeciesResearch(r, 'cachua', 'anatomyStudied', s.t);
  assert.equal(computePlantResearchStatus(r.species.cachua), 'anatomy_studied');
  r = recordSpeciesResearch(r, 'cachua', 'physiologyStudied', s.t);
  r = recordSpeciesResearch(r, 'cachua', 'ecologyStudied', s.t);
  assert.equal(computePlantResearchStatus(r.species.cachua), 'fully_researched');

  // Record experiment run
  const run = runExperiment('exp_light_photo', {}, 'cachua', s);
  r = recordExperimentRun(r, { ...run, conclusion: 'Có bão hòa sáng.' });
  assert.equal(r.completedTemplates.includes('exp_light_photo'), true);
  assert.equal(r.experimentHistory.length, 1);
});

test('Migration save cũ không có research và buildCompactSave giữ <= 100 khóa Firestore', () => {
  const legacy = createInitialState();
  if (legacy.eco) delete legacy.eco.research;
  const hydrated = hydrateState(legacy);
  assert.ok(hydrated.eco?.research);
  assert.equal(getResearchOverview(hydrated).level, 1);
  assert.equal(getResearchOverview(hydrated).fullyResearchedCount, 0);

  // Populate history & journal past compact save caps
  let r = ensureResearchState(hydrated);
  const baseRun = runExperiment('exp_light_photo', {}, 'cachua', hydrated);
  for (let i = 0; i < 15; i++) {
    r = recordExperimentRun(r, { ...baseRun, runId: `run-${i}`, createdAt: hydrated.t + i });
  }
  hydrated.eco!.research = r;

  const compact = buildCompactSave(hydrated);
  assert.ok(Object.keys(compact).length <= 100);
  const json = JSON.stringify(compact);
  assert.equal(json.includes('undefined'), false);
  const cEco = compact.eco as NonNullable<GameState['eco']>;
  assert.ok((cEco.research?.experimentHistory.length ?? 0) <= 10);
  assert.ok((cEco.research?.journal.length ?? 0) <= 12);
});
