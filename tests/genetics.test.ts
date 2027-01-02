import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompactSave } from '../src/game/compactSave';
import { BREED_COST, BREED_RECIPES, MAX_GENE_TOTAL, TRAITS } from '../src/game/data';
import { createInitialState, hydrateState } from '../src/game/engine';
import {
  CONSERVATION_MISSIONS,
  GENETIC_EXPERIMENTS,
  SELECTION_OBJECTIVE_ORDER,
  TRAIT_INHERITANCE_META,
  addSeedBankEntry,
  buildGeneticProfile,
  buildPedigreeTree,
  calculateGeneticDiversityIndex,
  calculateSelectionScore,
  ensureGeneticsState,
  predictInheritance,
  recordGeneticSimulation,
  removeSeedBankEntry,
  runMultiRegionGxE,
  runSelectionTrial,
  saveBreedingLine,
  simulateMendelianCross,
} from '../src/game/genetics';
import type { GameState, TraitLevels } from '../src/game/types';

// --- A. GENE SYSTEM INTEGRITY & GENOME PROFILE ---

test('Giữ nguyên 8 đặc tính di truyền (4 trội G,Y,P,V + 4 lặn d,r,m,h) và phân biệt Genotype/Phenotype', () => {
  assert.equal(TRAITS.length, 8);
  assert.equal(TRAIT_INHERITANCE_META.length, 8);
  assert.equal(BREED_RECIPES.length, 30);

  const codes = TRAITS.map((t) => t.code);
  assert.deepEqual(codes, ['G', 'Y', 'P', 'V', 'd', 'r', 'm', 'h']);

  const s = createInitialState();
  s.lv.cachua = [3, 2, 4, 1, 0, 2, 0, 1];
  const prof = buildGeneticProfile(s, 'cachua');
  assert.equal(prof.totalGeneLevel, 13);
  assert.equal(prof.dominantCodes.length, 4);
  assert.equal(prof.recessiveCodes.length, 2);
  assert.ok(prof.phenotypeSummary.length > 0);
  assert.ok(prof.geneticStability >= 25 && prof.geneticStability <= 99);
});

// --- B. MENDELIAN PUNNETT SQUARE & INHERITANCE PREDICTION ---

test('Sơ đồ Punnett tính đúng tỷ lệ Aa x Aa (25/50/25 kiểu gen, 75/25 kiểu hình)', () => {
  const cross = simulateMendelianCross('Aa', 'Aa');
  assert.equal(cross.grid.length, 4);
  assert.deepEqual(cross.genotypeRatio, { AA: 25, Aa: 50, aa: 25 });
  assert.deepEqual(cross.phenotypeRatio, { dominant: 75, recessive: 25 });

  const hom = simulateMendelianCross('AA', 'aa');
  assert.deepEqual(hom.genotypeRatio, { AA: 0, Aa: 100, aa: 0 });
  assert.deepEqual(hom.phenotypeRatio, { dominant: 100, recessive: 0 });
});

test('Dự đoán lai giống tất định, nhận diện 30 công thức, cặp không tương thích và không tiêu thụ tài nguyên', () => {
  const s = createInitialState();
  s.lv.xalach = [2, 1, 2, 0, 1, 1, 1, 0];
  s.lv.cachua = [1, 3, 2, 1, 0, 2, 0, 1];
  const coinBefore = s.coin;
  const waterBefore = s.water;

  const p1 = predictInheritance(s, 'xalach', 'cachua');
  const p2 = predictInheritance(s, 'xalach', 'cachua');
  assert.equal(p1.compatibility, 'compatible');
  assert.equal(p1.matchingRecipeId, 'r_tiato');
  assert.equal(p1.simulationSeed, p2.simulationSeed);
  assert.deepEqual(p1.traitForecasts, p2.traitForecasts);
  assert.deepEqual(p1.resourceCost, BREED_COST);
  assert.equal(p1.isPredictionOnly, true);

  // Never modifies resources or trait caps
  assert.equal(s.coin, coinBefore);
  assert.equal(s.water, waterBefore);
  for (const tf of p1.traitForecasts) {
    assert.ok(tf.predictedMax <= 5);
  }
  assert.ok(p1.traitForecasts.reduce((sum, tf) => sum + tf.predictedMax, 0) <= MAX_GENE_TOTAL);

  // Mushroom incompatible with flowering plant
  const bad = predictInheritance(s, 'mushroom', 'cachua');
  assert.equal(bad.compatibility, 'incompatible');
});

// --- C. SELECTIVE BREEDING & ENVIRONMENT x GENETICS ---

test('Selection Score phản ánh đúng mục tiêu và vùng sinh thái (không có dòng thắng tuyệt đối)', () => {
  assert.equal(SELECTION_OBJECTIVE_ORDER.length, 7);
  const s = createInitialState();
  const droughtLine: TraitLevels = [0, 0, 1, 0, 5, 2, 0, 2];
  const yieldLine: TraitLevels = [2, 5, 2, 4, 0, 1, 0, 1];

  const dScoreArid = calculateSelectionScore(s, 'cactus', droughtLine, 'drought_resistant', 'thung_lung_kho_han');
  const yScoreArid = calculateSelectionScore(s, 'cactus', yieldLine, 'drought_resistant', 'thung_lung_kho_han');
  assert.ok(dScoreArid > yScoreArid);

  const yScoreYield = calculateSelectionScore(s, 'cachua', yieldLine, 'high_yield', 'dong_bang_phu_sa');
  const dScoreYield = calculateSelectionScore(s, 'cachua', droughtLine, 'high_yield', 'dong_bang_phu_sa');
  assert.ok(yScoreYield > dScoreYield);

  const gxe = runMultiRegionGxE(s, 'cactus', droughtLine);
  assert.equal(gxe.length, 5);
  // Drought-resistant cactus consumes less water than unadapted traits
  const trialLow = runSelectionTrial(s, 'cactus', [0, 0, 0, 0, 0, 0, 0, 0], 'thung_lung_kho_han');
  const trialHigh = runSelectionTrial(s, 'cactus', droughtLine, 'thung_lung_kho_han');
  assert.ok(trialHigh.waterConsumption < trialLow.waterConsumption);
});

// --- D. GENETIC DIVERSITY, PEDIGREE, SEED BANK & CONSERVATION ---

test('Genetic Diversity Index nằm trong 0–100, Seed Bank không nhân đôi vật phẩm và Pedigree chống vòng lặp', () => {
  const s = createInitialState();
  s.lv.raumuong = [2, 1, 1, 0, 0, 1, 2, 0];
  s.lv.cactus = [0, 0, 2, 0, 4, 1, 0, 1];
  const invBefore = JSON.stringify(s.inv);

  const div = calculateGeneticDiversityIndex(s);
  assert.ok(div.score >= 0 && div.score <= 100);
  assert.ok(['Very Low', 'Low', 'Moderate', 'High', 'Very High'].includes(div.classification));

  // Add duplicate seed bank entries -> deduplicated cleanly
  let gen = ensureGeneticsState(s);
  const entry = {
    entryId: 'sb-1',
    plantId: 'cactus',
    label: 'Xương rồng mẫu',
    generation: 0,
    regionId: 'thung_lung_kho_han' as const,
    traitsSnapshot: [0, 0, 2, 0, 4, 1, 0, 1] as TraitLevels,
    highlightedTraits: ['P2', 'd4', 'r1', 'h1'],
    source: 'selection' as const,
    storedAt: s.t,
  };
  gen = addSeedBankEntry(gen, entry);
  gen = addSeedBankEntry(gen, { ...entry, entryId: 'sb-2' });
  assert.equal(gen.seedBank.length, 1);
  assert.equal(JSON.stringify(s.inv), invBefore); // never touches inventory

  gen = removeSeedBankEntry(gen, 'sb-1');
  assert.equal(gen.seedBank.length, 0);

  // Legacy pedigree (unknown parents) resolves safely with no cycles
  const legacyTree = buildPedigreeTree(s, 'raumuong');
  assert.equal(legacyTree.isLegacyUnknown, true);
  assert.equal(legacyTree.parentA, null);

  // Conservation missions & experiments definitions exist
  assert.equal(CONSERVATION_MISSIONS.length, 4);
  assert.equal(GENETIC_EXPERIMENTS.length, 8);
});

// --- E. MIGRATION & FIRESTORE COMPACT SAVE ---

test('Migration bảo toàn Gene cũ và buildCompactSave giữ <= 100 khóa Firestore', () => {
  const legacy = createInitialState();
  legacy.lv.cachua = [5, 5, 5, 5, 5, 5, 5, 5]; // simulated 40/40 maxed gene
  if (legacy.eco) delete legacy.eco.genetics;

  const hydrated = hydrateState(legacy);
  assert.ok(hydrated.eco?.genetics);
  assert.deepEqual(hydrated.lv.cachua, [5, 5, 5, 5, 5, 5, 5, 5]); // never reset!

  // Fill arrays beyond compact caps
  let gen = ensureGeneticsState(hydrated);
  for (let i = 0; i < 30; i++) {
    gen = saveBreedingLine(gen, {
      lineId: `line-${i}`,
      name: `Line ${i}`,
      sourcePlantId: 'cachua',
      parentAId: 'cachua',
      parentBId: null,
      generation: 1,
      objective: 'balanced',
      selectionScore: 70,
      geneticStability: 80,
      traitsSnapshot: [1, 1, 1, 1, 1, 1, 1, 1],
      highlightedTraits: ['G1'],
      regionId: 'dong_bang_phu_sa',
      trialResult: runSelectionTrial(hydrated, 'cachua', [1, 1, 1, 1, 1, 1, 1, 1], 'dong_bang_phu_sa'),
      createdAt: hydrated.t + i,
    });
    gen = recordGeneticSimulation(gen, {
      simId: `sim-${i}`,
      experimentType: 'test',
      parentAId: 'cachua',
      parentBId: 'xalach',
      seed: i,
      modelVersion: 'p5-gen-1.0.0',
      summary: 'ok',
      createdAt: hydrated.t + i,
    });
  }
  hydrated.eco!.genetics = gen;

  const compact = buildCompactSave(hydrated);
  assert.ok(Object.keys(compact).length <= 100);
  assert.equal(JSON.stringify(compact).includes('undefined'), false);
  const cEco = compact.eco as NonNullable<GameState['eco']>;
  assert.ok((cEco.genetics?.breedingLines.length ?? 0) <= 16);
  assert.ok((cEco.genetics?.simulations.length ?? 0) <= 12);
});
