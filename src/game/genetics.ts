import { BREED_COST, BREED_RECIPES, MAX_GENE_TOTAL, PLANTS, TRAITS } from './data.ts';
import { getPlotSoil } from './ecosystem.ts';
import { ensureLivingEcosystemState } from './livingEcosystem.ts';
import { REGION_DEFS, REGION_ORDER, ensureWorldState, getPlantRegionalSuitability, getRegionalEnvironmentState } from './world.ts';
import { simulatePhotosynthesis } from './research.ts';
import type {
  BreedingCompatibilityStatus,
  BreedingLineRecord,
  DiversityReport,
  GameState,
  GeneticProfileView,
  GeneticSimulationRecord,
  GeneticsState,
  InheritancePrediction,
  MendelianCrossResult,
  PedigreeNode,
  RegionKey,
  SeedBankEntry,
  SelectionObjectiveKey,
  SelectionTrialResult,
  TraitForecastItem,
  TraitInheritanceMeta,
  TraitLevels,
} from './types';

export const GENETICS_SCHEMA_VERSION = 1;
export const GENETICS_MODEL_VERSION = 'p5-gen-1.0.0';
export const MAX_BREEDING_LINES = 24;
export const MAX_SEED_BANK_ENTRIES = 36;
export const MAX_GENETIC_SIMULATIONS = 20;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0) % 1000000;
}

function readTraits(state: GameState, speciesId: string, specimenId?: string): TraitLevels {
  if (specimenId) {
    const sp = (state.specimens || []).find((s) => s.id === specimenId);
    if (sp && Array.isArray(sp.traits) && sp.traits.length === 8) {
      return [...sp.traits] as TraitLevels;
    }
  }
  const lv = state.lv?.[speciesId];
  if (Array.isArray(lv) && lv.length === 8) return [...lv] as TraitLevels;
  return [0, 0, 0, 0, 0, 0, 0, 0];
}

// --- MODULE A: TRAIT INHERITANCE METADATA & GENOME PROFILE ---

export const TRAIT_INHERITANCE_META: TraitInheritanceMeta[] = [
  {
    index: 0,
    code: 'G',
    name: 'Lớn nhanh',
    geneType: 'trội',
    inheritanceMode: 'dominant',
    modeLabel: 'Trội (mô hình gameplay)',
    note: 'Tăng tốc sinh trưởng (+10%/cấp); biểu hiện mạnh hơn khi nhiệt độ & nước phù hợp.',
  },
  {
    index: 1,
    code: 'Y',
    name: 'Sai quả',
    geneType: 'trội',
    inheritanceMode: 'polygenic',
    modeLabel: 'Đa gen (mô hình gameplay)',
    note: 'Giá trị & sản lượng chịu ảnh hưởng bởi cả dinh dưỡng NPK và thụ phấn P2.',
  },
  {
    index: 2,
    code: 'P',
    name: 'Quang hợp mạnh',
    geneType: 'trội',
    inheritanceMode: 'environment_influenced',
    modeLabel: 'Tương tác môi trường',
    note: 'Phát huy tối đa khi cường độ sáng tốt; bị giới hạn khi thiếu nước hoặc trời râm.',
  },
  {
    index: 3,
    code: 'V',
    name: 'Thu hoạch vàng',
    geneType: 'trội',
    inheritanceMode: 'incomplete_dominance',
    modeLabel: 'Trội không hoàn toàn',
    note: 'Tích lũy trung gian giữa hai bố mẹ khi lai giống.',
  },
  {
    index: 4,
    code: 'd',
    name: 'Chịu hạn',
    geneType: 'lặn',
    inheritanceMode: 'recessive',
    modeLabel: 'Lặn (giữ nước)',
    note: 'Biểu hiện rõ nhất trong điều kiện khô hạn (Thung lũng khô hạn P3).',
  },
  {
    index: 5,
    code: 'r',
    name: 'Kháng bệnh',
    geneType: 'lặn',
    inheritanceMode: 'polygenic',
    modeLabel: 'Đa gen kháng chịu',
    note: 'Phối hợp với thiên địch và cân bằng sinh học P2 để giảm thiệt hại.',
  },
  {
    index: 6,
    code: 'm',
    name: 'Ưa ẩm tự nhiên',
    geneType: 'lặn',
    inheritanceMode: 'environment_influenced',
    modeLabel: 'Tương tác ẩm độ',
    note: 'Phát huy tốt tại vùng mưa/đầm lầy; không thay thế thoát nước khi quá úng.',
  },
  {
    index: 7,
    code: 'h',
    name: 'Bất tử di truyền',
    geneType: 'lặn',
    inheritanceMode: 'recessive',
    modeLabel: 'Lặn (ổn định kế thừa)',
    note: 'Cải thiện xác suất kế thừa đặc tính tốt và đột biến bậc cao trong Phòng lai giống.',
  },
];

export function computeGeneticStability(traits: TraitLevels, purity?: number): number {
  const sum = traits.reduce((a, b) => a + b, 0);
  const base = typeof purity === 'number' && Number.isFinite(purity) ? purity : 68;
  const hBonus = (traits[7] || 0) * 3.5;
  const balanceBonus = sum > 0 ? 6 : 0;
  return Math.round(clamp(base * 0.72 + 16 + hBonus + balanceBonus, 25, 99));
}

export function buildGeneticProfile(
  state: GameState,
  speciesId: string,
  specimenId?: string,
  regionOverride?: RegionKey
): GeneticProfileView {
  const traits = readTraits(state, speciesId, specimenId);
  const sp = specimenId ? (state.specimens || []).find((s) => s.id === specimenId) : undefined;
  const world = ensureWorldState(state);
  const regionId = regionOverride || world.activeRegionId;
  const env = getRegionalEnvironmentState(regionId, state.t);
  const soil = getPlotSoil(state, 0);
  const suit = getPlantRegionalSuitability(speciesId, regionId);

  const dominantCodes = TRAITS.filter((t, i) => t.geneType === 'trội' && traits[i] > 0).map((t) => `${t.code}${traits[t.index]}`);
  const recessiveCodes = TRAITS.filter((t, i) => t.geneType === 'lặn' && traits[i] > 0).map((t) => `${t.code}${traits[t.index]}`);
  const totalGeneLevel = traits.reduce((a, b) => a + b, 0);

  // Phenotype modulation based on real P1/P3 environment
  const ph = simulatePhotosynthesis({
    light: env.sunlight,
    co2: 415,
    temperature: env.currentTemperature,
    water: soil.moisture,
    chlorophyll: 75 + traits[2] * 5,
    nutrients: Math.round((soil.nitrogen + soil.phosphorus + soil.potassium) / 3),
  });
  const envModifierPct = Math.round(clamp(ph.rate + (suit.isNative ? 12 : 0), 25, 115));

  const phenotypeSummary: string[] = [];
  if (traits[0] > 0) phenotypeSummary.push(`Sinh trưởng nhanh (+${traits[0] * 10}% gốc)`);
  if (traits[1] > 0) phenotypeSummary.push(`Giá trị thu hoạch tăng (+${traits[1] * 18}% gốc)`);
  if (traits[2] > 0) phenotypeSummary.push(`Quang hợp ${env.sunlight >= 65 ? 'rất mạnh' : 'bị hạn chế do thiếu sáng'}`);
  if (traits[4] > 0) phenotypeSummary.push(`Chịu hạn ${regionId === 'thung_lung_kho_han' ? 'phát huy tối đa' : 'ổn định'}`);
  if (traits[5] > 0) phenotypeSummary.push(`Giảm áp lực bệnh (-${Math.min(60, traits[5] * 12)}% suy giảm)`);
  if (traits[6] > 0) phenotypeSummary.push(`Hấp thụ ẩm ${regionId === 'dam_lay_ho_nuoc' ? 'rất hợp' : 'ổn định'}`);
  if (phenotypeSummary.length === 0) phenotypeSummary.push('Chưa nâng đặc tính — biểu hiện theo nền loài gốc.');

  const generation = sp
    ? sp.parentASpecies && sp.parentBSpecies
      ? 1
      : 0
    : 0;

  return {
    plantId: speciesId,
    specimenId: sp?.id,
    commonName: PLANTS[speciesId]?.n || speciesId,
    traits,
    totalGeneLevel,
    dominantCodes,
    recessiveCodes,
    geneticStability: computeGeneticStability(traits, sp?.purity),
    generation,
    parentASpecies: sp?.parentASpecies || null,
    parentBSpecies: sp?.parentBSpecies || null,
    phenotypeSummary,
    envModifierPct,
    regionId,
  };
}

// --- MODULE B: MENDELIAN PUNNETT SQUARE & INHERITANCE PREDICTION ---

function splitAlleles(g: 'AA' | 'Aa' | 'aa'): [string, string] {
  return [g[0], g[1]];
}

function normalizeGenotype(a: string, b: string): 'AA' | 'Aa' | 'aa' {
  if (a === 'A' && b === 'A') return 'AA';
  if (a === 'a' && b === 'a') return 'aa';
  return 'Aa';
}

/** Educational Mendelian cross simulator — strictly labeled as simplified teaching model. */
export function simulateMendelianCross(
  parentA: 'AA' | 'Aa' | 'aa',
  parentB: 'AA' | 'Aa' | 'aa',
  traitLabel = 'Tính trạng trội–lặn mẫu'
): MendelianCrossResult {
  const aAlleles = splitAlleles(parentA);
  const bAlleles = splitAlleles(parentB);
  const grid: MendelianCrossResult['grid'] = [];
  const counts = { AA: 0, Aa: 0, aa: 0 };

  for (const x of aAlleles) {
    for (const y of bAlleles) {
      const g = normalizeGenotype(x, y);
      counts[g] += 1;
      grid.push({
        cell: `${x} × ${y}`,
        genotype: g,
        phenotype: g === 'aa' ? 'recessive' : 'dominant',
      });
    }
  }

  return {
    traitLabel,
    parentA,
    parentB,
    grid,
    genotypeRatio: {
      AA: counts.AA * 25,
      Aa: counts.Aa * 25,
      aa: counts.aa * 25,
    },
    phenotypeRatio: {
      dominant: (counts.AA + counts.Aa) * 25,
      recessive: counts.aa * 25,
    },
    disclaimer: 'Mô hình giáo dục đơn giản hóa (Aa × Aa → 25% AA : 50% Aa : 25% aa). Không áp đặt máy móc cho cả 8 gen gameplay.',
  };
}

export function predictInheritance(
  state: GameState,
  parentAId: string,
  parentBId: string,
  parentASpecId?: string,
  parentBSpecId?: string
): InheritancePrediction {
  const lvA = readTraits(state, parentAId, parentASpecId);
  const lvB = readTraits(state, parentBId, parentBSpecId);
  const recipe =
    parentAId !== parentBId
      ? BREED_RECIPES.find(
          (r) =>
            (r.parentA === parentAId && r.parentB === parentBId) ||
            (r.parentA === parentBId && r.parentB === parentAId)
        )
      : undefined;

  let compatibility: BreedingCompatibilityStatus = 'unknown';
  let compatibilityLabel = 'Lai tự do (chưa có công thức cố định)';
  if (recipe) {
    compatibility = 'compatible';
    compatibilityLabel = 'Tương thích (có công thức lai)';
  } else if (parentAId === parentBId) {
    compatibility = 'conditional';
    compatibilityLabel = 'Tự thụ / Lai cùng loài (giữ dòng)';
  } else if (parentAId === 'mushroom' || parentBId === 'mushroom') {
    compatibility = 'incompatible';
    compatibilityLabel = 'Không tương thích (nhóm nấm khác giới thực vật)';
  }

  // Trait similarity (0..100)
  const diffSum = lvA.reduce((acc, v, i) => acc + Math.abs(v - lvB[i]), 0);
  const geneticSimilarity = Math.round(clamp(100 - (diffSum / MAX_GENE_TOTAL) * 100, 0, 100));

  const hBoost = Math.max(lvA[7], lvB[7]) * 4;
  const traitForecasts: TraitForecastItem[] = TRAIT_INHERITANCE_META.map((meta, i) => {
    const a = lvA[i];
    const b = lvB[i];
    const minP = Math.min(a, b);
    const maxP = Math.max(a, b);
    const predictedMin = Math.max(0, Math.floor((a + b) / 2));
    const predictedMax = Math.min(5, maxP);
    const baseProb =
      meta.geneType === 'trội'
        ? maxP > 0
          ? 62 + maxP * 5
          : 15
        : minP > 0
          ? 58 + minP * 6
          : maxP > 0
            ? 28 + maxP * 4
            : 10;
    return {
      index: i,
      code: meta.code,
      name: meta.name,
      geneType: meta.geneType,
      inheritanceMode: meta.inheritanceMode,
      parentALevel: a,
      parentBLevel: b,
      predictedMin,
      predictedMax,
      expressionProbability: Math.round(clamp(baseProb + hBoost, 8, 95)),
    };
  });

  const seed = hashSeed(`${parentAId}:${parentBId}:${lvA.join(',')}:${lvB.join(',')}`);
  const recipeDiscovered = recipe ? state.discoveredRecipes.includes(recipe.id) : false;
  const potentialPhenotype = recipe
    ? recipeDiscovered
      ? `Có thể tạo ra ${PLANTS[recipe.resultId]?.n || recipe.resultId} (đã khám phá).`
      : 'Khám phá công thức lai ẩn mới!'
    : compatibility === 'incompatible'
      ? 'Không khuyến khích lai khác giới sinh học.'
      : `Kế thừa chọn lọc giữa ${PLANTS[parentAId]?.n || parentAId} và ${PLANTS[parentBId]?.n || parentBId}.`;

  return {
    parentAId,
    parentBId,
    compatibility,
    compatibilityLabel,
    matchingRecipeId: recipe?.id || null,
    matchingResultId: recipe?.resultId || null,
    recipeDiscovered,
    geneticSimilarity,
    traitForecasts,
    potentialPhenotype,
    resourceCost: { coin: BREED_COST.coin, water: BREED_COST.water },
    simulationSeed: seed,
    modelVersion: GENETICS_MODEL_VERSION,
    isPredictionOnly: true,
  };
}

// --- MODULE D: SELECTIVE BREEDING & SELECTION SCORE ---

export const SELECTION_OBJECTIVES: Record<
  SelectionObjectiveKey,
  { key: SelectionObjectiveKey; label: string; desc: string; weights: TraitLevels }
> = {
  fast_growth: {
    key: 'fast_growth',
    label: 'Dòng lớn nhanh',
    desc: 'Ưu tiên tốc độ sinh trưởng và quang hợp.',
    weights: [4.0, 1.0, 2.2, 0.5, 0.6, 0.7, 0.5, 0.5],
  },
  high_yield: {
    key: 'high_yield',
    label: 'Dòng năng suất cao',
    desc: 'Ưu tiên sai quả và thu hoạch vàng.',
    weights: [1.2, 4.2, 1.6, 2.5, 0.4, 0.8, 0.4, 0.4],
  },
  drought_resistant: {
    key: 'drought_resistant',
    label: 'Dòng chịu hạn',
    desc: 'Tối ưu giữ ẩm, bền bỉ tại Thung lũng khô hạn.',
    weights: [0.6, 0.6, 1.0, 0.4, 4.5, 1.5, 0.3, 1.1],
  },
  disease_resistant: {
    key: 'disease_resistant',
    label: 'Dòng kháng bệnh',
    desc: 'Ưu tiên sức chống chịu và ổn định sinh học.',
    weights: [0.5, 0.8, 0.8, 0.4, 0.8, 4.6, 0.9, 1.2],
  },
  high_photosynthesis: {
    key: 'high_photosynthesis',
    label: 'Dòng quang hợp mạnh',
    desc: 'Tận dụng ánh nắng và dinh dưỡng NPK.',
    weights: [1.5, 1.2, 4.5, 0.5, 0.6, 0.6, 0.6, 0.5],
  },
  environmental_adaptation: {
    key: 'environmental_adaptation',
    label: 'Dòng thích nghi vùng',
    desc: 'Ưu tiên khớp khí hậu và thổ nhưỡng vùng đang nghiên cứu.',
    weights: [1.0, 1.0, 1.4, 0.5, 1.8, 1.8, 1.8, 0.7],
  },
  balanced: {
    key: 'balanced',
    label: 'Dòng cân bằng',
    desc: 'Phát triển hài hòa mọi nhóm đặc tính.',
    weights: [1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25],
  },
};

export const SELECTION_OBJECTIVE_ORDER: SelectionObjectiveKey[] = [
  'fast_growth',
  'high_yield',
  'drought_resistant',
  'disease_resistant',
  'high_photosynthesis',
  'environmental_adaptation',
  'balanced',
];

export function runSelectionTrial(
  state: GameState,
  speciesId: string,
  traits: TraitLevels,
  regionId: RegionKey
): SelectionTrialResult {
  const env = getRegionalEnvironmentState(regionId, state.t);
  const living = ensureLivingEcosystemState(state);
  const suit = getPlantRegionalSuitability(speciesId, regionId);
  const baseWater = regionId === 'thung_lung_kho_han' ? 42 : regionId === 'dam_lay_ho_nuoc' ? 88 : 66;

  const ph = simulatePhotosynthesis({
    light: env.sunlight,
    co2: 415,
    temperature: env.currentTemperature,
    water: baseWater,
    chlorophyll: 72 + traits[2] * 5,
    nutrients: 74,
  });

  const growthRate = round1(clamp(ph.rate * 0.68 + traits[0] * 6.5 + (suit.isNative ? 10 : 0), 10, 100));
  const harvestQuality = round1(
    clamp(52 + traits[1] * 7.5 + living.pollinationIndex * 0.14 + (suit.isNative ? 8 : 0), 15, 100)
  );
  const waterConsumption = round1(
    clamp(68 + (regionId === 'thung_lung_kho_han' ? 16 : regionId === 'dam_lay_ho_nuoc' ? -12 : 0) - traits[4] * 7.2, 18, 95)
  );
  const diseaseResistance = round1(
    clamp(42 + traits[5] * 9.5 + living.biodiversityScore * 0.15 - (regionId === 'rung_nhiet_doi' ? 10 : 0), 15, 100)
  );
  const envCompatibility = round1(
    clamp(
      50 +
        (suit.isNative ? 24 : 0) +
        (regionId === 'thung_lung_kho_han' ? traits[4] * 5 : 0) +
        (regionId === 'dam_lay_ho_nuoc' ? traits[6] * 5 : 0) +
        (env.sunlight >= 60 ? traits[2] * 3.5 : 0),
      20,
      100
    )
  );
  const survivalPerformance = round1(
    clamp((envCompatibility * 0.4 + diseaseResistance * 0.35 + (100 - waterConsumption) * 0.25), 20, 100)
  );

  return {
    regionId,
    regionName: REGION_DEFS[regionId].regionName,
    growthRate,
    harvestQuality,
    waterConsumption,
    diseaseResistance,
    envCompatibility,
    survivalPerformance,
  };
}

export function calculateSelectionScore(
  state: GameState,
  speciesId: string,
  traits: TraitLevels,
  objective: SelectionObjectiveKey,
  regionId: RegionKey
): number {
  const def = SELECTION_OBJECTIVES[objective];
  const maxWeighted = def.weights.reduce((s, w) => s + w * 5, 0);
  const traitWeighted = def.weights.reduce((s, w, i) => s + w * traits[i], 0);
  const traitPart = (traitWeighted / Math.max(1, maxWeighted)) * 62;

  const trial = runSelectionTrial(state, speciesId, traits, regionId);
  let trialPart = 0;
  if (objective === 'drought_resistant') trialPart = (100 - trial.waterConsumption) * 0.38;
  else if (objective === 'disease_resistant') trialPart = trial.diseaseResistance * 0.38;
  else if (objective === 'high_yield') trialPart = trial.harvestQuality * 0.38;
  else if (objective === 'fast_growth') trialPart = trial.growthRate * 0.38;
  else if (objective === 'environmental_adaptation') trialPart = trial.envCompatibility * 0.38;
  else trialPart = trial.survivalPerformance * 0.38;

  return round1(clamp(traitPart + trialPart, 0, 100));
}

export function runMultiRegionGxE(
  state: GameState,
  speciesId: string,
  traits: TraitLevels
): SelectionTrialResult[] {
  return REGION_ORDER.map((rid) => runSelectionTrial(state, speciesId, traits, rid));
}

// --- MODULE E: GENETIC DIVERSITY, PEDIGREE & SEED BANK ---

export function calculateGeneticDiversityIndex(
  state: GameState,
  speciesIds?: string[]
): DiversityReport {
  const gen = ensureGeneticsState(state);
  const ids = (speciesIds && speciesIds.length > 0 ? speciesIds : Object.keys(state.lv || {})).filter(
    (id) => PLANTS[id]
  );

  // Trait diversity: count distinct trait profiles + active trait coverage
  const activeTraitMask = new Set<number>();
  const distinctSignatures = new Set<string>();
  let totalStab = 0;
  const lvSums: number[] = [];

  for (const id of ids) {
    const lv = readTraits(state, id);
    distinctSignatures.add(lv.join('-'));
    lv.forEach((v, i) => {
      if (v > 0) activeTraitMask.add(i);
    });
    lvSums.push(lv.reduce((a, b) => a + b, 0));
    totalStab += computeGeneticStability(lv);
  }

  const traitDiversity = round1(clamp((activeTraitMask.size / 8) * 100, 0, 100));
  const lineageDiversity = round1(
    clamp((Math.min(12, distinctSignatures.size + gen.breedingLines.length) / 12) * 100, 0, 100)
  );
  const parentSet = new Set<string>();
  for (const sp of state.specimens || []) {
    if (sp.parentASpecies) parentSet.add(sp.parentASpecies);
    if (sp.parentBSpecies) parentSet.add(sp.parentBSpecies);
  }
  const parentDiversity = round1(clamp((Math.min(10, parentSet.size) / 10) * 100, 0, 100));

  const mean = lvSums.length > 0 ? lvSums.reduce((a, b) => a + b, 0) / lvSums.length : 0;
  const variance =
    lvSums.length > 1 ? lvSums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / lvSums.length : 0;
  const populationVariation = round1(clamp(Math.sqrt(variance) * 12 + (distinctSignatures.size > 1 ? 18 : 0), 0, 100));
  const geneticStability = round1(ids.length > 0 ? totalStab / ids.length : 60);

  const score = Math.round(
    clamp(
      traitDiversity * 0.28 +
        lineageDiversity * 0.24 +
        parentDiversity * 0.16 +
        populationVariation * 0.16 +
        geneticStability * 0.16,
      0,
      100
    )
  );

  let classification: DiversityReport['classification'] = 'Moderate';
  let labelVi = 'Trung bình';
  if (score < 20) {
    classification = 'Very Low';
    labelVi = 'Rất thấp';
  } else if (score < 40) {
    classification = 'Low';
    labelVi = 'Thấp';
  } else if (score < 60) {
    classification = 'Moderate';
    labelVi = 'Trung bình';
  } else if (score < 80) {
    classification = 'High';
    labelVi = 'Cao';
  } else {
    classification = 'Very High';
    labelVi = 'Rất cao';
  }

  return {
    score,
    classification,
    labelVi,
    traitDiversity,
    lineageDiversity,
    parentDiversity,
    populationVariation,
    geneticStability,
    note: 'Chỉ số tổng hợp nội bộ dựa trên độ phủ 8 đặc tính, dòng chọn lọc và phả hệ trong game.',
  };
}

/** Cycle-safe pedigree tree builder supporting Legacy Pedigree (unknown parents). */
export function buildPedigreeTree(
  state: GameState,
  speciesOrSpecimenId: string,
  maxDepth = 3
): PedigreeNode {
  const specimens = state.specimens || [];
  const visited = new Set<string>();

  const buildNode = (id: string, depth: number, genLabel: number): PedigreeNode => {
    const sp = specimens.find((s) => s.id === id);
    const speciesId = sp ? sp.speciesId : id;
    const nodeKey = `${id}@${depth}`;
    const label = PLANTS[speciesId]?.n || speciesId;
    const traits = readTraits(state, speciesId, sp?.id);

    if (depth >= maxDepth || visited.has(id) || !sp || (!sp.parentASpecies && !sp.parentBSpecies)) {
      return {
        id: nodeKey,
        speciesId,
        label,
        generation: genLabel,
        isLegacyUnknown: !sp || (!sp.parentASpecies && !sp.parentBSpecies),
        traits,
        parentA: null,
        parentB: null,
      };
    }

    visited.add(id);
    const pA = sp.parentASpecies
      ? buildNode(sp.parentASpecies, depth + 1, Math.max(0, genLabel - 1))
      : null;
    const pB = sp.parentBSpecies
      ? buildNode(sp.parentBSpecies, depth + 1, Math.max(0, genLabel - 1))
      : null;
    return {
      id: nodeKey,
      speciesId,
      label,
      generation: genLabel,
      isLegacyUnknown: false,
      traits,
      parentA: pA,
      parentB: pB,
    };
  };

  return buildNode(speciesOrSpecimenId, 0, specimens.some((s) => s.id === speciesOrSpecimenId) ? 1 : 0);
}

// --- CONSERVATION MISSIONS ---

export interface ConservationMissionDef {
  id: string;
  title: string;
  desc: string;
  reward: { coin: number; essence: number };
  check: (state: GameState, gen: GeneticsState, div: DiversityReport) => { current: number; target: number; met: boolean };
}

export const CONSERVATION_MISSIONS: ConservationMissionDef[] = [
  {
    id: 'cons_seedbank_3',
    title: 'Lưu trữ nguồn gen cơ bản',
    desc: 'Lưu ít nhất 3 mẫu tham chiếu vào Ngân hàng hạt giống.',
    reward: { coin: 70, essence: 8 },
    check: (_s, gen) => {
      const c = gen.seedBank.length;
      return { current: c, target: 3, met: c >= 3 };
    },
  },
  {
    id: 'cons_line_2',
    title: 'Phát triển dòng chọn lọc',
    desc: 'Hoàn thành và lưu 2 dòng cây chọn lọc.',
    reward: { coin: 95, essence: 12 },
    check: (_s, gen) => {
      const c = gen.breedingLines.length;
      return { current: c, target: 2, met: c >= 2 };
    },
  },
  {
    id: 'cons_regions_2',
    title: 'Bảo tồn đa vùng sinh thái',
    desc: 'Lưu giống đại diện từ ít nhất 2 vùng sinh thái P3 khác nhau.',
    reward: { coin: 110, essence: 14 },
    check: (_s, gen) => {
      const regions = new Set(gen.seedBank.map((e) => e.regionId));
      const c = regions.size;
      return { current: c, target: 2, met: c >= 2 };
    },
  },
  {
    id: 'cons_div_60',
    title: 'Đa dạng di truyền mức Cao',
    desc: 'Đạt chỉ số Đa dạng di truyền từ 60/100 trở lên.',
    reward: { coin: 140, essence: 18 },
    check: (_s, _gen, div) => ({ current: div.score, target: 60, met: div.score >= 60 }),
  },
];

// --- PERSISTENCE & SAFE ACTIONS ---

export function createInitialGeneticsState(t: number): GeneticsState {
  return {
    schemaVersion: GENETICS_SCHEMA_VERSION,
    breedingLines: [],
    seedBank: [],
    simulations: [],
    conservationClaimed: [],
    lastUpdatedAt: t,
  };
}

export function ensureGeneticsState(state: GameState): GeneticsState {
  const raw = state.eco?.genetics;
  if (!raw || typeof raw !== 'object') {
    return createInitialGeneticsState(state.t);
  }
  return {
    schemaVersion: GENETICS_SCHEMA_VERSION,
    breedingLines: Array.isArray(raw.breedingLines) ? raw.breedingLines.slice(0, MAX_BREEDING_LINES) : [],
    seedBank: Array.isArray(raw.seedBank) ? raw.seedBank.slice(0, MAX_SEED_BANK_ENTRIES) : [],
    simulations: Array.isArray(raw.simulations) ? raw.simulations.slice(0, MAX_GENETIC_SIMULATIONS) : [],
    conservationClaimed: Array.isArray(raw.conservationClaimed) ? raw.conservationClaimed.slice(0, 20) : [],
    lastUpdatedAt: Number.isFinite(raw.lastUpdatedAt) ? raw.lastUpdatedAt : state.t,
  };
}

export function saveBreedingLine(
  gen: GeneticsState,
  line: BreedingLineRecord
): GeneticsState {
  if (gen.breedingLines.some((l) => l.lineId === line.lineId)) return gen;
  return {
    ...gen,
    breedingLines: [line, ...gen.breedingLines].slice(0, MAX_BREEDING_LINES),
    lastUpdatedAt: line.createdAt,
  };
}

export function addSeedBankEntry(
  gen: GeneticsState,
  entry: SeedBankEntry
): GeneticsState {
  // Prevent exact duplicates for same species+generation+traits
  const sig = `${entry.plantId}:${entry.generation}:${entry.traitsSnapshot.join(',')}:${entry.regionId}`;
  if (
    gen.seedBank.some(
      (e) => `${e.plantId}:${e.generation}:${e.traitsSnapshot.join(',')}:${e.regionId}` === sig
    )
  ) {
    return gen;
  }
  return {
    ...gen,
    seedBank: [entry, ...gen.seedBank].slice(0, MAX_SEED_BANK_ENTRIES),
    lastUpdatedAt: entry.storedAt,
  };
}

export function removeSeedBankEntry(gen: GeneticsState, entryId: string): GeneticsState {
  return {
    ...gen,
    seedBank: gen.seedBank.filter((e) => e.entryId !== entryId),
  };
}

export function recordGeneticSimulation(
  gen: GeneticsState,
  sim: GeneticSimulationRecord
): GeneticsState {
  if (gen.simulations.some((s) => s.simId === sim.simId)) return gen;
  return {
    ...gen,
    simulations: [sim, ...gen.simulations].slice(0, MAX_GENETIC_SIMULATIONS),
    lastUpdatedAt: sim.createdAt,
  };
}

export const GENETIC_EXPERIMENTS = [
  { id: 'gexp_dom_rec', title: 'TN 01 – Gen trội & Gen lặn (Punnett)' },
  { id: 'gexp_inherit', title: 'TN 02 – Dự đoán kế thừa giữa 2 bố mẹ' },
  { id: 'gexp_geno_pheno', title: 'TN 03 – Kiểu gen vs Kiểu hình theo môi trường' },
  { id: 'gexp_multi_gen', title: 'TN 04 – So sánh đặc tính qua thế hệ' },
  { id: 'gexp_diversity', title: 'TN 05 – Chỉ số đa dạng di truyền' },
  { id: 'gexp_env_pheno', title: 'TN 06 – Ảnh hưởng P1/P3 lên biểu hiện gen' },
  { id: 'gexp_selection', title: 'TN 07 – Chấm điểm chọn lọc dòng cây' },
  { id: 'gexp_region_gxe', title: 'TN 08 – Thích nghi kiểu gen × 5 vùng P3' },
] as const;

export function getTraitSummary(traits: TraitLevels): string[] {
  return TRAITS.filter((_t, i) => traits[i] > 0).map((t) => `${t.code}${traits[t.index]}`);
}
