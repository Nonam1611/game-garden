import { PLANTS } from './data.ts';
import { SOIL_TYPES, getPlantEnvironmentProfile } from './ecosystem.ts';
import {
  KNOWLEDGE_ARTICLES,
  RESEARCH_BRANCH_ORDER,
  RESEARCH_SCHEMA_VERSION,
  RESEARCH_SIMULATION_VERSION,
  RESEARCH_XP_LEVELS,
  VERIFIED_SPECIES_DATA,
} from './researchData.ts';
import {
  REGION_DEFS,
  REGION_ORDER,
  ensureWorldState,
  getPlantRegionalSuitability,
  getRegionalEnvironmentState,
} from './world.ts';
import type {
  ExperimentDataPoint,
  ExperimentRunRecord,
  ExperimentTemplateId,
  GameState,
  PlantResearchProgress,
  PlantResearchStatus,
  PlantScientificProfile,
  RegionKey,
  ResearchBranchKey,
  ResearchJournalEntry,
  ResearchState,
  SoilTypeKey,
} from './types';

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

// --- LEVEL & STATUS HELPERS ---

export function getResearchLevelFromXp(xp: number): number {
  let lvl = 1;
  for (let i = 1; i < RESEARCH_XP_LEVELS.length; i++) {
    if (xp >= RESEARCH_XP_LEVELS[i]) lvl = i + 1;
  }
  return lvl;
}

export function computePlantResearchStatus(prog?: PlantResearchProgress): PlantResearchStatus {
  if (!prog) return 'undiscovered';
  if (prog.anatomyStudied && prog.physiologyStudied && prog.ecologyStudied) return 'fully_researched';
  if (prog.ecologyStudied) return 'ecology_studied';
  if (prog.physiologyStudied) return 'physiology_studied';
  if (prog.anatomyStudied) return 'anatomy_studied';
  if (prog.observedCount > 0) return 'observed';
  return 'undiscovered';
}

export function getResearchStatusLabel(status: PlantResearchStatus): string {
  switch (status) {
    case 'fully_researched':
      return 'Hoàn tất nghiên cứu';
    case 'ecology_studied':
      return 'Đã nghiên cứu sinh thái';
    case 'physiology_studied':
      return 'Đã nghiên cứu sinh lý';
    case 'anatomy_studied':
      return 'Đã nghiên cứu giải phẫu';
    case 'observed':
      return 'Đã quan sát';
    default:
      return 'Chưa nghiên cứu';
  }
}

// --- SCIENTIFIC ENCYCLOPEDIA PROFILE (read-only across all 300 species) ---

const TAXO_LABELS = {
  flowering_dicot: 'Thực vật hạt kín (Hai lá mầm)',
  flowering_monocot: 'Thực vật hạt kín (Một lá mầm)',
  aquatic: 'Thực vật thủy sinh / bán thủy sinh',
  succulent: 'Thực vật mọng nước',
  fern_spore: 'Thực vật có mạch sinh sản bào tử',
  fungus_like: 'Nhóm nấm (không phải thực vật)',
};

const REPRO_LABELS = {
  flowering_seed: 'Hoa → thụ phấn/thụ tinh → hạt & quả',
  spore_bearing: 'Túi bào tử → phát tán bào tử',
  vegetative_bulb: 'Hoa/hạt kết hợp nhân giống sinh dưỡng',
  mycelial_spore: 'Hệ sợi nấm & bào tử thể quả',
};

const ADAPT_LABELS = {
  xerophyte: 'Chịu hạn (Xerophyte)',
  hydrophyte: 'Ưa nước / thủy sinh (Hydrophyte)',
  mesophyte: 'Trung sinh (Mesophyte)',
  shade_tolerant: 'Ưa bóng (Shade-tolerant)',
};

export function getPlantScientificProfile(plantId: string): PlantScientificProfile {
  const def = PLANTS[plantId];
  const arch = def?.variantOf || plantId;
  const verified = VERIFIED_SPECIES_DATA[plantId] || VERIFIED_SPECIES_DATA[arch];

  if (verified) {
    const isVariant = Boolean(def?.variantOf && def.variantOf !== plantId);
    return {
      plantId,
      commonName: def?.n || plantId,
      scientificName: isVariant ? null : verified.scientificName || null,
      family: verified.family || null,
      taxonomicGroup: verified.taxonomicGroup,
      taxonomicLabel: TAXO_LABELS[verified.taxonomicGroup],
      growthType: verified.growthType,
      reproductionType: verified.reproductionType,
      reproductionLabel: REPRO_LABELS[verified.reproductionType],
      adaptationGroup: verified.adaptationGroup,
      adaptationLabel: ADAPT_LABELS[verified.adaptationGroup],
      hasTrueFlowers: verified.hasTrueFlowers,
      verificationStatus: isVariant ? 'simplified_model' : verified.scientificName ? 'verified' : 'simplified_model',
      notes: isVariant
        ? `Biến thể hư cấu dựa trên nhóm ${TAXO_LABELS[verified.taxonomicGroup]}. ${verified.notes}`
        : verified.notes,
    };
  }

  // Fallback for plants without verified binomial: NEVER fabricate fake Latin names!
  const envProf = getPlantEnvironmentProfile(plantId);
  const isDry = envProf.waterRequirement === 'low';
  const isWet = envProf.waterRequirement === 'high';
  const adaptationGroup = isDry ? 'xerophyte' : isWet ? 'hydrophyte' : 'mesophyte';
  return {
    plantId,
    commonName: def?.n || plantId,
    scientificName: null,
    family: null,
    taxonomicGroup: isDry ? 'succulent' : isWet ? 'aquatic' : 'flowering_dicot',
    taxonomicLabel: 'Chưa xác minh phân loại học',
    growthType: def && def.days <= 4 ? 'Chu kỳ ngắn (trong game)' : 'Chu kỳ trung bình/dài (trong game)',
    reproductionType: 'flowering_seed',
    reproductionLabel: 'Chưa xác minh — mô hình giáo dục mặc định',
    adaptationGroup,
    adaptationLabel: ADAPT_LABELS[adaptationGroup],
    hasTrueFlowers: true,
    verificationStatus: 'unverified',
    notes: 'Chưa có hồ sơ phân loại học được xác minh cho loài này. Các thông số môi trường lấy từ dữ liệu mô phỏng trong game.',
  };
}

// --- GROWTH STAGES (linked read-only to real PLANTS[id].days) ---

export interface GrowthStageInfo {
  id: string;
  label: string;
  rangePct: [number, number];
  desc: string;
  isCurrent: boolean;
}

export function getPlantGrowthStages(plantId: string, currentGrowthDays: number): GrowthStageInfo[] {
  const def = PLANTS[plantId];
  const prof = getPlantScientificProfile(plantId);
  const totalDays = Math.max(1, def?.days || 5);
  const pct = clamp((currentGrowthDays / totalDays) * 100, 0, 100);

  const stages = prof.hasTrueFlowers
    ? [
        { id: 'seed', label: 'Hạt giống', rangePct: [0, 5] as [number, number], desc: 'Giai đoạn ngủ nghỉ bảo vệ phôi.' },
        { id: 'germination', label: 'Nảy mầm', rangePct: [5, 16] as [number, number], desc: 'Hấp thụ nước, rễ mầm mọc trước (GA kích hoạt).' },
        { id: 'seedling', label: 'Cây con', rangePct: [16, 35] as [number, number], desc: 'Lá mầm và lá thật đầu tiên quang hợp.' },
        { id: 'vegetative', label: 'Sinh trưởng sinh dưỡng', rangePct: [35, 62] as [number, number], desc: 'Phát triển thân, lá và mạng rễ mạnh.' },
        { id: 'flowering', label: 'Ra hoa & Thụ phấn', rangePct: [62, 82] as [number, number], desc: 'Phân hóa mầm hoa, thu hút thụ phấn.' },
        { id: 'fruiting', label: 'Tạo quả & Hạt', rangePct: [82, 98] as [number, number], desc: 'Tích lũy đường và dưỡng chất (ethylene khi chín).' },
        { id: 'maturity', label: 'Trưởng thành', rangePct: [98, 100.1] as [number, number], desc: 'Sẵn sàng thu hoạch hoặc phát tán giống.' },
      ]
    : [
        { id: 'spore', label: 'Bào tử', rangePct: [0, 12] as [number, number], desc: 'Bào tử đơn bào chờ điều kiện ẩm thích hợp.' },
        { id: 'germination', label: 'Nảy mầm bào tử', rangePct: [12, 32] as [number, number], desc: 'Phát triển hệ sợi hoặc nguyên tản ban đầu.' },
        { id: 'vegetative', label: 'Tăng trưởng mô', rangePct: [32, 68] as [number, number], desc: 'Mở rộng cơ quan hấp thụ và dự trữ.' },
        { id: 'sporulation', label: 'Hình thành thể bào tử', rangePct: [68, 96] as [number, number], desc: 'Tạo cấu trúc mang bào tử mới.' },
        { id: 'maturity', label: 'Phát tán bào tử', rangePct: [96, 100.1] as [number, number], desc: 'Hoàn tất vòng đời không hoa.' },
      ];

  return stages.map((st, idx) => ({
    ...st,
    isCurrent: pct >= st.rangePct[0] && (pct < st.rangePct[1] || (idx === stages.length - 1 && pct >= 100)),
  }));
}

// --- MODULE C: DETERMINISTIC PHYSIOLOGY SIMULATORS ---

export interface PhotosynthesisParams {
  light: number; // 0..100 (% saturation scale)
  co2: number; // 50..1200 ppm
  temperature: number; // 5..45 C
  water: number; // 0..100 %
  chlorophyll: number; // 0..100 %
  nutrients: number; // 0..100 %
}

export interface PhotosynthesisResult {
  rate: number; // 0..100 normalized simulation index
  oxygenProduction: number; // relative units
  carbonAssimilation: number; // relative units
  relativeGrowth: number; // 0..100
  limitingFactor: string;
  factors: {
    light: number;
    co2: number;
    temperature: number;
    water: number;
    chlorophyll: number;
    nutrients: number;
  };
}

/** Bounded Michaelis-Menten + bell-curve temperature model with Liebig's Law limiting factor. */
export function simulatePhotosynthesis(p: PhotosynthesisParams): PhotosynthesisResult {
  const light = clamp(p.light, 0, 100);
  const co2 = clamp(p.co2, 50, 1200);
  const temp = clamp(p.temperature, 5, 45);
  const water = clamp(p.water, 0, 100);
  const chloro = clamp(p.chlorophyll, 0, 100);
  const nut = clamp(p.nutrients, 0, 100);

  // Saturating rectangular hyperbola (never infinite linear!)
  const fLight = light / (light + 22); // ~0.82 at 100%
  const fCo2 = co2 / (co2 + 260); // ~0.61 at 400ppm, ~0.82 at 1200ppm
  // Enzyme temperature response (optimum ~25C, declines sharply <10C or >36C)
  const fTemp = temp <= 25
    ? Math.max(0.05, Math.exp(-Math.pow((25 - temp) / 14, 2)))
    : Math.max(0.05, Math.exp(-Math.pow((temp - 25) / 11, 2)));
  // Water & stomatal aperture effect
  const fWater = water <= 15 ? 0.08 : clamp((water - 10) / 55, 0.08, 1);
  const fChloro = clamp(0.1 + (chloro / 100) * 0.9, 0.1, 1);
  const fNut = clamp(0.2 + (nut / 100) * 0.8, 0.2, 1);

  const normalized = {
    light: round2(fLight / 0.82),
    co2: round2(fCo2 / 0.82),
    temperature: round2(fTemp),
    water: round2(fWater),
    chlorophyll: round2(fChloro),
    nutrients: round2(fNut),
  };

  // Blend multiplicative envelope with Liebig's minimum law
  const entries: Array<[string, number]> = [
    ['Ánh sáng', normalized.light],
    ['Nồng độ CO₂', normalized.co2],
    ['Nhiệt độ', normalized.temperature],
    ['Nước khả dụng', normalized.water],
    ['Diệp lục', normalized.chlorophyll],
    ['Dinh dưỡng khoáng', normalized.nutrients],
  ];
  entries.sort((a, b) => a[1] - b[1]);
  const limitingFactor = entries[0][0];

  const minVal = Math.min(1, entries[0][1]);
  const prod = Math.min(1, normalized.light) * Math.min(1, normalized.co2) * fTemp * fWater * fChloro * fNut;
  const combined = 0.55 * minVal + 0.45 * Math.pow(Math.max(0, prod), 0.35);
  const rate = round1(clamp(combined * (light === 0 ? 0 : 100), 0, 100));

  return {
    rate,
    oxygenProduction: round1(rate * 0.88),
    carbonAssimilation: round1(rate * 0.94),
    relativeGrowth: round1(clamp(rate * 0.92, 0, 100)),
    limitingFactor: light === 0 ? 'Ánh sáng (tối hoàn toàn)' : limitingFactor,
    factors: normalized,
  };
}

export interface TranspirationParams {
  airTemp: number; // 5..45 C
  airHumidity: number; // 15..100 % (distinct from soil moisture!)
  windSpeed: number; // 0..40 km/h
  light: number; // 0..100 %
  stomatalConductance: number; // 0..100 %
  soilMoisture: number; // 0..100 %
}

export interface TranspirationResult {
  rate: number; // 0..100 normalized index
  stomatalAperture: number; // 0..100 % open
  vpdKpa: number; // simplified vapor pressure deficit
  balanceStatus: 'balanced' | 'moderate_loss' | 'water_stress';
  statusLabel: string;
}

export function simulateTranspiration(p: TranspirationParams): TranspirationResult {
  const airT = clamp(p.airTemp, 5, 45);
  const airH = clamp(p.airHumidity, 15, 100);
  const wind = clamp(p.windSpeed, 0, 40);
  const light = clamp(p.light, 0, 100);
  const cond = clamp(p.stomatalConductance, 0, 100);
  const soilM = clamp(p.soilMoisture, 0, 100);

  // Saturation vapor pressure (Tetens approximation, kPa)
  const svp = 0.6108 * Math.exp((17.27 * airT) / (airT + 237.3));
  const vpd = round2(Math.max(0.05, svp * (1 - airH / 100)));

  // Guard cells close when soil is dry (ABA signal) or in darkness
  const droughtClosing = soilM < 30 ? clamp((soilM - 5) / 25, 0.12, 1) : 1;
  const lightOpening = 0.25 + (light / 100) * 0.75;
  const stomatalAperture = Math.round(clamp(cond * droughtClosing * lightOpening, 4, 100));

  const windBoost = 0.75 + Math.min(0.95, wind / 22);
  const rate = round1(clamp((vpd / 3.8) * (stomatalAperture / 100) * windBoost * 95, 0, 100));

  let balanceStatus: TranspirationResult['balanceStatus'] = 'balanced';
  let statusLabel = 'Cân bằng nước ổn định';
  if (soilM < 28 || (rate > 68 && soilM < 55)) {
    balanceStatus = 'water_stress';
    statusLabel = 'Căng thẳng nước — khí khổng đóng dần';
  } else if (rate > 52) {
    balanceStatus = 'moderate_loss';
    statusLabel = 'Thoát hơi nhanh — cần chú ý độ ẩm đất';
  }

  return { rate, stomatalAperture, vpdKpa: vpd, balanceStatus, statusLabel };
}

export interface UptakeParams {
  soilType: SoilTypeKey;
  soilMoisture: number; // 0..100 %
  soilPh: number; // 4.0..9.0
  nitrogen: number; // 0..100
  phosphorus: number; // 0..100
  potassium: number; // 0..100
  rootHealth: number; // 0..100
}

export interface UptakeResult {
  waterFlux: number; // 0..100 Soil -> Root -> Xylem -> Leaf
  phAvailability: { n: number; p: number; k: number }; // 0..1
  effectiveUptake: { n: number; p: number; k: number }; // 0..100
  overallEfficiency: number; // 0..100
  note: string;
}

export function simulateWaterMineralUptake(p: UptakeParams): UptakeResult {
  const soilDef = SOIL_TYPES[p.soilType] || SOIL_TYPES.loam;
  const moist = clamp(p.soilMoisture, 0, 100);
  const ph = clamp(p.soilPh, 4, 9);
  const rootH = clamp(p.rootHealth, 0, 100) / 100;

  // Classic agricultural pH availability curves (simplified educational model)
  const phN = clamp(1 - Math.abs(ph - 6.6) / 3.0, 0.25, 1);
  const phP = clamp(1 - Math.abs(ph - 6.4) / 1.9, 0.18, 1); // P locks up fast in very acidic/alkaline soil
  const phK = clamp(1 - Math.abs(ph - 6.8) / 3.2, 0.28, 1);

  // Waterlog reduces root oxygen and cuts active uptake
  const aerationFactor = moist > 88 ? clamp(1 - (moist - 88) * 0.045 * (1.2 - soilDef.drainageRate * 0.4), 0.3, 1) : 1;
  const moistFactor = moist < 20 ? clamp(moist / 25, 0.1, 1) : 1;

  const waterFlux = round1(clamp((moist / 75) * rootH * aerationFactor * 92, 0, 100));
  const effN = round1(clamp(p.nitrogen * phN * rootH * moistFactor * aerationFactor, 0, 100));
  const effP = round1(clamp(p.phosphorus * phP * rootH * moistFactor * aerationFactor, 0, 100));
  const effK = round1(clamp(p.potassium * phK * rootH * moistFactor * aerationFactor, 0, 100));
  const overall = round1((effN + effP + effK) / 3);

  const note =
    moist > 88
      ? 'Đất quá ướt giảm oxy quanh rễ — hạn chế hấp thụ chủ động khoáng chất.'
      : ph < 5.5
        ? 'Đất chua làm cố định Phốt-pho (P), giảm hiệu quả hút khoáng.'
        : ph > 7.6
          ? 'Đất kiềm làm giảm khả năng hòa tan vi lượng và Phốt-pho (P).'
          : 'Môi trường vùng rễ thuận lợi cho vận chuyển Soil → Lông hút → Xylem → Lá.';

  return {
    waterFlux,
    phAvailability: { n: round2(phN), p: round2(phP), k: round2(phK) },
    effectiveUptake: { n: effN, p: effP, k: effK },
    overallEfficiency: overall,
    note,
  };
}

export interface RespirationParams {
  glucose: number; // 0..100
  oxygen: number; // 0..100
  temperature: number; // 5..45 C
  photosynthesisRate: number; // 0..100 (for net carbon balance)
}

export interface RespirationResult {
  respirationRate: number; // 0..100
  atpProduction: number; // relative ATP units
  co2Released: number;
  netCarbonBalance: number; // photosynthesis - respiration
  balanceNote: string;
}

export function simulateRespiration(p: RespirationParams): RespirationResult {
  const glu = clamp(p.glucose, 0, 100) / 100;
  const ox = clamp(p.oxygen, 0, 100) / 100;
  const temp = clamp(p.temperature, 5, 45);
  // Respiration rises with temperature up to ~38C before declining
  const tFactor = temp <= 38 ? 0.25 + (temp / 38) * 0.75 : Math.max(0.2, 1 - (temp - 38) / 12);
  const respRate = round1(clamp((glu * 0.55 + ox * 0.45) * Math.min(1, glu * 1.4) * Math.min(1, ox * 1.4) * tFactor * 42, 0, 48));
  const net = round1(clamp(p.photosynthesisRate, 0, 100) - respRate);

  return {
    respirationRate: respRate,
    atpProduction: round1(respRate * 1.15),
    co2Released: round1(respRate * 0.96),
    netCarbonBalance: net,
    balanceNote:
      net > 5
        ? 'Quang hợp vượt hô hấp — cây tích lũy chất hữu cơ để sinh trưởng.'
        : net < -5
          ? 'Hô hấp vượt quang hợp (vd: ban đêm hoặc thiếu sáng) — cây tiêu hao chất dự trữ.'
          : 'Gần điểm bù ánh sáng — quang hợp xấp xỉ hô hấp.',
  };
}

export type HormonePhenomenonKey =
  | 'phototropism'
  | 'gravitropism'
  | 'apical_dominance'
  | 'germination'
  | 'ripening';

export function simulateHormonePhenomenon(
  phenomenon: HormonePhenomenonKey,
  stimulus: number // 0..100
): { title: string; responsePct: number; hormoneNote: string; angleDeg: number } {
  const s = clamp(stimulus, 0, 100);
  switch (phenomenon) {
    case 'phototropism':
      return {
        title: 'Hướng sáng (Phototropism)',
        responsePct: round1(s * 0.85),
        angleDeg: round1((s / 100) * 32),
        hormoneNote: 'Auxin di chuyển về phía khuất sáng giúp tế bào bên tối dãn dài hơn → thân uốn cong về phía nguồn sáng.',
      };
    case 'gravitropism':
      return {
        title: 'Hướng trọng lực (Gravitropism)',
        responsePct: round1(s * 0.9),
        angleDeg: round1((s / 100) * 45),
        hormoneNote: 'Auxin tích tụ ở mặt dưới rễ nằm ngang gây ức chế dãn dài → rễ cong xuống theo chiều trọng lực.',
      };
    case 'apical_dominance':
      return {
        title: 'Ưu thế ngọn (Apical Dominance)',
        responsePct: round1(100 - s * 0.72),
        angleDeg: 0,
        hormoneNote: s > 50
          ? 'Khi đỉnh ngọn bị cắt, auxin giảm và cytokinin chiếm ưu thế → các chồi bên bật mạnh.'
          : 'Auxin từ chồi ngọn ức chế chồi bên giúp thân chính vươn cao.',
      };
    case 'germination':
      return {
        title: 'Nảy mầm hạt (Seed Germination)',
        responsePct: round1(s * 0.92),
        angleDeg: 0,
        hormoneNote: s > 40
          ? 'Đủ ẩm làm tăng tỷ lệ Gibberellin/ABA → kích hoạt enzyme phân giải tinh bột nuôi mầm.'
          : 'ABA cao giữ hạt ngủ nghỉ để tránh nảy mầm khi thiếu nước.',
      };
    case 'ripening':
      return {
        title: 'Chín quả (Fruit Ripening)',
        responsePct: round1(s * 0.96),
        angleDeg: 0,
        hormoneNote: 'Khí Ethylene tăng kích thích enzyme làm mềm vỏ, đổi sắc tố và tăng vị ngọt của quả.',
      };
  }
}

export function runLimitingFactorSweep(
  base: PhotosynthesisParams,
  variableKey: 'light' | 'co2' | 'temperature' | 'water' | 'nutrients'
): ExperimentDataPoint[] {
  const ranges: Record<typeof variableKey, number[]> = {
    light: [0, 10, 20, 35, 50, 65, 80, 100],
    co2: [100, 200, 300, 400, 600, 800, 1000, 1200],
    temperature: [6, 12, 18, 24, 28, 34, 40, 44],
    water: [5, 15, 25, 40, 55, 70, 85, 100],
    nutrients: [10, 25, 40, 55, 70, 85, 100],
  };
  return ranges[variableKey].map((val) => {
    const res = simulatePhotosynthesis({ ...base, [variableKey]: val });
    const unit = variableKey === 'co2' ? ' ppm' : variableKey === 'temperature' ? '°C' : '%';
    return {
      x: val,
      xLabel: `${val}${unit}`,
      y: res.rate,
      note: `Giới hạn: ${res.limitingFactor}`,
    };
  });
}

// --- MODULE F: EXPERIMENT TEMPLATES & DETERMINISTIC WORKBENCH ---

export interface ExperimentTemplateDef {
  id: ExperimentTemplateId;
  title: string;
  branch: ResearchBranchKey;
  independentVarLabel: string;
  dependentVarLabel: string;
  description: string;
  defaultParams: Record<string, number>;
  controls: Array<{ key: string; label: string; min: number; max: number; step: number; unit: string }>;
}

export const EXPERIMENT_TEMPLATES: ExperimentTemplateDef[] = [
  {
    id: 'exp_light_photo',
    title: 'TN 01 – Ánh sáng & Quang hợp',
    branch: 'physiology',
    independentVarLabel: 'Cường độ ánh sáng (%)',
    dependentVarLabel: 'Tốc độ quang hợp (mô phỏng)',
    description: 'Giữ cố định CO₂, nhiệt độ, nước và quan sát điểm bão hòa ánh sáng.',
    defaultParams: { co2: 420, temperature: 25, water: 70, chlorophyll: 85, nutrients: 75 },
    controls: [
      { key: 'co2', label: 'Nồng độ CO₂', min: 150, max: 1100, step: 50, unit: 'ppm' },
      { key: 'temperature', label: 'Nhiệt độ', min: 10, max: 40, step: 1, unit: '°C' },
      { key: 'water', label: 'Nước khả dụng', min: 10, max: 100, step: 5, unit: '%' },
      { key: 'nutrients', label: 'Dinh dưỡng khoáng', min: 15, max: 100, step: 5, unit: '%' },
    ],
  },
  {
    id: 'exp_temp_growth',
    title: 'TN 02 – Nhiệt độ & Sinh trưởng',
    branch: 'development',
    independentVarLabel: 'Nhiệt độ môi trường (°C)',
    dependentVarLabel: 'Sinh trưởng ròng (Quang hợp − Hô hấp)',
    description: 'Khảo sát khoảng nhiệt tối ưu của enzyme và tác động của hô hấp khi quá nóng.',
    defaultParams: { light: 75, co2: 420, water: 70, nutrients: 75 },
    controls: [
      { key: 'light', label: 'Ánh sáng', min: 15, max: 100, step: 5, unit: '%' },
      { key: 'co2', label: 'CO₂', min: 200, max: 1000, step: 50, unit: 'ppm' },
      { key: 'water', label: 'Độ ẩm đất', min: 15, max: 100, step: 5, unit: '%' },
    ],
  },
  {
    id: 'exp_ph_uptake',
    title: 'TN 03 – pH đất & Hấp thụ dinh dưỡng',
    branch: 'physiology',
    independentVarLabel: 'Độ pH đất',
    dependentVarLabel: 'Hiệu quả hấp thụ khoáng (%)',
    description: 'Liên kết trực tiếp mô hình pH/NPK của P1 để quan sát khóa Phốt-pho ở đất chua/kiềm.',
    defaultParams: { soilMoisture: 62, nitrogen: 75, phosphorus: 75, potassium: 75, rootHealth: 85 },
    controls: [
      { key: 'soilMoisture', label: 'Độ ẩm đất', min: 15, max: 95, step: 5, unit: '%' },
      { key: 'rootHealth', label: 'Sức khỏe rễ', min: 20, max: 100, step: 5, unit: '%' },
      { key: 'phosphorus', label: 'Hàm lượng P', min: 20, max: 100, step: 5, unit: '%' },
    ],
  },
  {
    id: 'exp_water_transpiration',
    title: 'TN 04 – Ẩm không khí & Thoát hơi nước',
    branch: 'physiology',
    independentVarLabel: 'Độ ẩm không khí (%)',
    dependentVarLabel: 'Tốc độ thoát hơi nước',
    description: 'Tách biệt rõ độ ẩm không khí và độ ẩm đất để thấy cơ chế đóng/mở khí khổng.',
    defaultParams: { airTemp: 27, windSpeed: 10, light: 80, stomatalConductance: 85, soilMoisture: 65 },
    controls: [
      { key: 'airTemp', label: 'Nhiệt độ khí', min: 12, max: 40, step: 1, unit: '°C' },
      { key: 'windSpeed', label: 'Tốc độ gió', min: 0, max: 35, step: 5, unit: 'km/g' },
      { key: 'soilMoisture', label: 'Độ ẩm đất', min: 10, max: 100, step: 5, unit: '%' },
    ],
  },
  {
    id: 'exp_region_adaptation',
    title: 'TN 05 – Thích nghi qua 5 vùng P3',
    branch: 'ecology',
    independentVarLabel: 'Vùng sinh thái (P3)',
    dependentVarLabel: 'Mức độ phù hợp tương đối (%)',
    description: 'So sánh tốc độ sinh lý ước tính của một loài cây trên cả 5 vùng khí hậu hiện tại.',
    defaultParams: { nutrients: 70, chlorophyll: 85 },
    controls: [
      { key: 'nutrients', label: 'Độ màu mỡ nền', min: 30, max: 100, step: 5, unit: '%' },
    ],
  },
  {
    id: 'exp_pollination_fruit',
    title: 'TN 06 – Thụ phấn & Đậu quả (P2)',
    branch: 'development',
    independentVarLabel: 'Chỉ số thụ phấn (%)',
    dependentVarLabel: 'Hiệu suất đậu quả (%)',
    description: 'Đọc mô hình thụ phấn P2 để khảo sát ảnh hưởng của côn trùng lên sản lượng quả.',
    defaultParams: { flowerHealth: 85, water: 70 },
    controls: [
      { key: 'flowerHealth', label: 'Sức khỏe hoa', min: 30, max: 100, step: 5, unit: '%' },
      { key: 'water', label: 'Độ ẩm đất', min: 20, max: 100, step: 5, unit: '%' },
    ],
  },
];

/** Deterministic simulation runner — NEVER mutates live GameState. */
export function runExperiment(
  templateId: ExperimentTemplateId,
  inputParams: Record<string, number>,
  plantId: string,
  state: GameState
): ExperimentRunRecord {
  const tpl = EXPERIMENT_TEMPLATES.find((t) => t.id === templateId) || EXPERIMENT_TEMPLATES[0];
  const world = ensureWorldState(state);
  const regionId: RegionKey = world.activeRegionId;
  const mergedParams: Record<string, number> = { ...tpl.defaultParams, ...inputParams };
  const seed = Math.abs(
    `${templateId}:${plantId}:${regionId}`.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17)
  ) % 100000;

  let points: ExperimentDataPoint[] = [];
  let summary = '';
  let limitingFactor: string | undefined;

  if (templateId === 'exp_light_photo') {
    const base: PhotosynthesisParams = {
      light: 0,
      co2: mergedParams.co2,
      temperature: mergedParams.temperature,
      water: mergedParams.water,
      chlorophyll: mergedParams.chlorophyll ?? 85,
      nutrients: mergedParams.nutrients,
    };
    points = runLimitingFactorSweep(base, 'light');
    const peak = simulatePhotosynthesis({ ...base, light: 100 });
    limitingFactor = peak.limitingFactor;
    summary = `Tại ánh sáng 100%, tốc độ đạt ${peak.rate}/100. Yếu tố giới hạn tiếp theo: ${peak.limitingFactor}.`;
  } else if (templateId === 'exp_temp_growth') {
    const temps = [8, 14, 18, 22, 26, 30, 35, 40];
    points = temps.map((temp) => {
      const ph = simulatePhotosynthesis({
        light: mergedParams.light,
        co2: mergedParams.co2,
        temperature: temp,
        water: mergedParams.water,
        chlorophyll: 85,
        nutrients: 75,
      });
      const resp = simulateRespiration({
        glucose: 80,
        oxygen: 90,
        temperature: temp,
        photosynthesisRate: ph.rate,
      });
      return {
        x: temp,
        xLabel: `${temp}°C`,
        y: Math.max(0, resp.netCarbonBalance),
        ySecondary: resp.respirationRate,
        note: `QH ${ph.rate} / HH ${resp.respirationRate}`,
      };
    });
    const best = [...points].sort((a, b) => b.y - a.y)[0];
    summary = `Tích lũy ròng tối ưu ở ~${best.xLabel} (mô phỏng ${best.y}/100).`;
  } else if (templateId === 'exp_ph_uptake') {
    const phs = [4.2, 4.8, 5.4, 6.0, 6.5, 7.0, 7.6, 8.2, 8.8];
    points = phs.map((ph) => {
      const up = simulateWaterMineralUptake({
        soilType: state.eco?.plotSoils?.['0']?.soilType || 'loam',
        soilMoisture: mergedParams.soilMoisture,
        soilPh: ph,
        nitrogen: mergedParams.nitrogen ?? 75,
        phosphorus: mergedParams.phosphorus,
        potassium: mergedParams.potassium ?? 75,
        rootHealth: mergedParams.rootHealth,
      });
      return {
        x: ph,
        xLabel: `pH ${ph}`,
        y: up.overallEfficiency,
        ySecondary: up.effectiveUptake.p,
        note: `P hiệu quả: ${up.effectiveUptake.p}%`,
      };
    });
    const best = [...points].sort((a, b) => b.y - a.y)[0];
    summary = `Hiệu suất hút khoáng cao nhất tại ${best.xLabel} (${best.y}%).`;
  } else if (templateId === 'exp_water_transpiration') {
    const hums = [20, 30, 45, 60, 75, 85, 95];
    points = hums.map((airHumidity) => {
      const tr = simulateTranspiration({
        airTemp: mergedParams.airTemp,
        airHumidity,
        windSpeed: mergedParams.windSpeed,
        light: mergedParams.light ?? 80,
        stomatalConductance: mergedParams.stomatalConductance ?? 85,
        soilMoisture: mergedParams.soilMoisture,
      });
      return {
        x: airHumidity,
        xLabel: `${airHumidity}%`,
        y: tr.rate,
        ySecondary: tr.stomatalAperture,
        note: `VPD ${tr.vpdKpa} kPa · Khí khổng ${tr.stomatalAperture}%`,
      };
    });
    summary = `Khi ẩm không khí tăng từ 20% lên 95%, thoát hơi giảm từ ${points[0].y} xuống ${points[points.length - 1].y}.`;
  } else if (templateId === 'exp_region_adaptation') {
    const suit = getPlantRegionalSuitability(plantId, regionId);
    points = REGION_ORDER.map((rid, idx) => {
      const rEnv = getRegionalEnvironmentState(rid, state.t);
      const isNative = getPlantRegionalSuitability(plantId, rid).isNative;
      const ph = simulatePhotosynthesis({
        light: rEnv.sunlight,
        co2: 415,
        temperature: rEnv.currentTemperature,
        water: rid === 'thung_lung_kho_han' ? 42 : rid === 'dam_lay_ho_nuoc' ? 88 : 68,
        chlorophyll: mergedParams.chlorophyll ?? 85,
        nutrients: mergedParams.nutrients,
      });
      const score = round1(clamp(ph.rate + (isNative ? 16 : 0), 0, 100));
      return {
        x: idx,
        xLabel: REGION_DEFS[rid].shortName,
        y: score,
        note: isNative ? 'Cây bản địa vùng' : `Nhiệt ${rEnv.currentTemperature}°C`,
      };
    });
    summary = `Vùng ưa hợp nhất: ${REGION_DEFS[suit.preferredRegion].regionName}.`;
  } else {
    // exp_pollination_fruit (linked to P2)
    const prof = getPlantScientificProfile(plantId);
    const levels = [0, 20, 40, 60, 80, 100];
    const healthF = clamp(mergedParams.flowerHealth, 30, 100) / 100;
    const waterF = clamp(mergedParams.water, 20, 100) / 100;
    points = levels.map((poll) => {
      const yieldPct = prof.hasTrueFlowers
        ? round1(clamp((48 + (poll / 100) * 52) * healthF * (0.55 + waterF * 0.45), 0, 100))
        : round1(clamp(65 * healthF * (0.6 + waterF * 0.4), 0, 100));
      return {
        x: poll,
        xLabel: `${poll}%`,
        y: yieldPct,
        note: prof.hasTrueFlowers ? 'Tăng đậu quả nhờ thụ phấn' : 'Cây không hoa — không phụ thuộc thụ phấn',
      };
    });
    summary = prof.hasTrueFlowers
      ? `Thụ phấn 100% nâng hiệu suất đậu quả mô phỏng lên ${points[points.length - 1].y}%.`
      : 'Loài này không sinh sản bằng hoa nên chỉ số thụ phấn không làm đổi kết quả.';
  }

  return {
    runId: `run-${templateId}-${seed}-${Math.round(state.t * 10)}`,
    templateId,
    title: tpl.title,
    plantId,
    regionId,
    independentVar: tpl.independentVarLabel,
    dependentVar: tpl.dependentVarLabel,
    controlledVars: { ...mergedParams },
    inputParams: { ...mergedParams, plantId, regionId },
    points,
    summary,
    limitingFactor,
    conclusion: '',
    simulationVersion: RESEARCH_SIMULATION_VERSION,
    randomSeed: seed,
    isSimulation: true,
    createdAt: state.t,
  };
}

// --- PERSISTENCE & MIGRATION ---

export function createInitialResearchState(t: number): ResearchState {
  return {
    schemaVersion: RESEARCH_SCHEMA_VERSION,
    researchXp: 0,
    researchLevel: 1,
    discoveredArticles: [],
    branchXp: { anatomy: 0, cell: 0, physiology: 0, development: 0, ecology: 0 },
    species: {},
    experimentHistory: [],
    journal: [],
    completedTemplates: [],
    lastUpdatedAt: t,
  };
}

export function ensureResearchState(state: GameState): ResearchState {
  const raw = state.eco?.research;
  if (!raw || typeof raw !== 'object') {
    return createInitialResearchState(state.t);
  }
  const xp = Math.max(0, Math.floor(Number(raw.researchXp) || 0));
  const branchXp: Record<ResearchBranchKey, number> = {
    anatomy: Math.max(0, Math.floor(Number(raw.branchXp?.anatomy) || 0)),
    cell: Math.max(0, Math.floor(Number(raw.branchXp?.cell) || 0)),
    physiology: Math.max(0, Math.floor(Number(raw.branchXp?.physiology) || 0)),
    development: Math.max(0, Math.floor(Number(raw.branchXp?.development) || 0)),
    ecology: Math.max(0, Math.floor(Number(raw.branchXp?.ecology) || 0)),
  };
  return {
    schemaVersion: RESEARCH_SCHEMA_VERSION,
    researchXp: xp,
    researchLevel: getResearchLevelFromXp(xp),
    discoveredArticles: Array.isArray(raw.discoveredArticles) ? raw.discoveredArticles.slice(0, 60) : [],
    branchXp,
    species: raw.species && typeof raw.species === 'object' ? { ...raw.species } : {},
    experimentHistory: Array.isArray(raw.experimentHistory) ? raw.experimentHistory.slice(0, 20) : [],
    journal: Array.isArray(raw.journal) ? raw.journal.slice(0, 30) : [],
    completedTemplates: Array.isArray(raw.completedTemplates) ? raw.completedTemplates.slice(0, 20) : [],
    lastUpdatedAt: Number.isFinite(raw.lastUpdatedAt) ? raw.lastUpdatedAt : state.t,
  };
}

function appendJournal(list: ResearchJournalEntry[], entry: ResearchJournalEntry): ResearchJournalEntry[] {
  if (list.some((j) => j.id === entry.id)) return list;
  return [entry, ...list].slice(0, 30);
}

export function recordArticleDiscovered(
  research: ResearchState,
  articleId: string,
  t: number
): ResearchState {
  const article = KNOWLEDGE_ARTICLES.find((a) => a.articleId === articleId);
  if (!article) return research;
  // Verify prerequisites met
  const prereqsOk = article.prerequisiteIds.every((pid) => research.discoveredArticles.includes(pid));
  if (!prereqsOk || research.discoveredArticles.includes(articleId)) return research;

  const nextXp = research.researchXp + article.xpReward;
  return {
    ...research,
    researchXp: nextXp,
    researchLevel: getResearchLevelFromXp(nextXp),
    discoveredArticles: [...research.discoveredArticles, articleId],
    branchXp: {
      ...research.branchXp,
      [article.branch]: (research.branchXp[article.branch] || 0) + article.xpReward,
    },
    journal: appendJournal(research.journal, {
      id: `art-${articleId}`,
      kind: 'article',
      title: `Mở khóa kiến thức: ${article.title}`,
      detail: article.summary,
      branch: article.branch,
      timestamp: t,
    }),
    lastUpdatedAt: t,
  };
}

export function recordExperimentRun(
  research: ResearchState,
  run: ExperimentRunRecord
): ResearchState {
  const firstTime = !research.completedTemplates.includes(run.templateId);
  const xpGain = firstTime ? 40 : 10;
  const tpl = EXPERIMENT_TEMPLATES.find((t) => t.id === run.templateId);
  const branch: ResearchBranchKey = tpl?.branch || 'physiology';
  const nextXp = research.researchXp + xpGain;

  return {
    ...research,
    researchXp: nextXp,
    researchLevel: getResearchLevelFromXp(nextXp),
    branchXp: {
      ...research.branchXp,
      [branch]: (research.branchXp[branch] || 0) + xpGain,
    },
    completedTemplates: firstTime ? [...research.completedTemplates, run.templateId] : research.completedTemplates,
    experimentHistory: [run, ...research.experimentHistory].slice(0, 20),
    journal: appendJournal(research.journal, {
      id: `exp-${run.runId}`,
      kind: 'experiment',
      title: `Thí nghiệm: ${run.title}`,
      detail: run.conclusion || run.summary,
      branch,
      plantId: run.plantId,
      timestamp: run.createdAt,
    }),
    lastUpdatedAt: run.createdAt,
  };
}

export function recordSpeciesResearch(
  research: ResearchState,
  plantId: string,
  field: 'anatomyStudied' | 'physiologyStudied' | 'ecologyStudied',
  t: number
): ResearchState {
  const prev: PlantResearchProgress = research.species[plantId] || {
    plantId,
    anatomyStudied: false,
    physiologyStudied: false,
    ecologyStudied: false,
    observedCount: 0,
    lastStudiedAt: t,
  };
  const already = prev[field];
  const nextProg: PlantResearchProgress = {
    ...prev,
    [field]: true,
    observedCount: prev.observedCount + 1,
    lastStudiedAt: t,
  };
  const xpGain = already ? 0 : 18;
  const nextXp = research.researchXp + xpGain;
  const branch: ResearchBranchKey =
    field === 'anatomyStudied' ? 'anatomy' : field === 'physiologyStudied' ? 'physiology' : 'ecology';

  const plantName = PLANTS[plantId]?.n || plantId;
  return {
    ...research,
    researchXp: nextXp,
    researchLevel: getResearchLevelFromXp(nextXp),
    branchXp: {
      ...research.branchXp,
      [branch]: (research.branchXp[branch] || 0) + xpGain,
    },
    species: {
      ...research.species,
      [plantId]: nextProg,
    },
    journal: already
      ? research.journal
      : appendJournal(research.journal, {
          id: `sp-${plantId}-${field}`,
          kind: 'species',
          title: `Hồ sơ nghiên cứu: ${plantName}`,
          detail:
            field === 'anatomyStudied'
              ? 'Đã khảo sát giải phẫu & nhóm thực vật.'
              : field === 'physiologyStudied'
                ? 'Đã chạy mô phỏng sinh lý.'
                : 'Đã phân tích thích nghi sinh thái theo vùng.',
          branch,
          plantId,
          timestamp: t,
        }),
    lastUpdatedAt: t,
  };
}

export function getResearchOverview(state: GameState) {
  const research = ensureResearchState(state);
  const studiedSpeciesCount = Object.values(research.species).filter(
    (s) => s.anatomyStudied || s.physiologyStudied || s.ecologyStudied
  ).length;
  const fullyResearchedCount = Object.values(research.species).filter(
    (s) => computePlantResearchStatus(s) === 'fully_researched'
  ).length;
  return {
    research,
    level: research.researchLevel,
    xp: research.researchXp,
    discoveredCount: research.discoveredArticles.length,
    totalArticles: KNOWLEDGE_ARTICLES.length,
    completedProjects: research.completedTemplates.length,
    totalTemplates: EXPERIMENT_TEMPLATES.length,
    studiedSpeciesCount,
    fullyResearchedCount,
    branchSummary: RESEARCH_BRANCH_ORDER.map((bid) => {
      const total = KNOWLEDGE_ARTICLES.filter((a) => a.branch === bid).length;
      const done = KNOWLEDGE_ARTICLES.filter(
        (a) => a.branch === bid && research.discoveredArticles.includes(a.articleId)
      ).length;
      return { branchId: bid, done, total, xp: research.branchXp[bid] || 0 };
    }),
  };
}
