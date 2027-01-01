import { PLANTS } from './data';
import type {
  BattleElement,
  BattleSkillDef,
  BattleStageDef,
  BattleStats,
  GameState,
  TraitLevels,
} from './types';

export const MAX_PLANT_LEVEL = 100;
export const MAX_BATTLE_DECK = 3;

export function getPlantLevel(state: Pick<GameState, 'plantLv'>, plantId: string): number {
  const raw = state.plantLv?.[plantId];
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
  return Math.max(1, Math.min(MAX_PLANT_LEVEL, Math.floor(raw)));
}

/** Upgrade cost from `level` to `level + 1` (balanced curve across Lv.1 -> Lv.100). */
export function getLevelUpCost(level: number, tier: number): { coin: number; essence: number } {
  if (level >= MAX_PLANT_LEVEL) return { coin: 0, essence: 0 };
  const tierMult = 1 + tier * 0.22;
  const coin = Math.round((16 + level * 9 + Math.pow(level, 1.38) * 1.45) * tierMult);
  const essence = level < 10
    ? Math.max(1, Math.round((1 + Math.floor(level / 4)) * (1 + tier * 0.15)))
    : Math.round((2 + level * 0.42 + Math.pow(level, 1.15) * 0.2) * (1 + tier * 0.18));
  return { coin, essence };
}

/** Total cost and actual steps reachable for upgrading +1 / +5 / +10 levels at once. */
export function getBatchLevelUpCost(
  currentLevel: number,
  steps: number,
  tier: number
): { steps: number; targetLevel: number; coin: number; essence: number } {
  const cappedSteps = Math.max(0, Math.min(steps, MAX_PLANT_LEVEL - currentLevel));
  let coin = 0;
  let essence = 0;
  for (let i = 0; i < cappedSteps; i++) {
    const c = getLevelUpCost(currentLevel + i, tier);
    coin += c.coin;
    essence += c.essence;
  }
  return {
    steps: cappedSteps,
    targetLevel: currentLevel + cappedSteps,
    coin,
    essence,
  };
}

/** Farming & combat bonuses granted by a plant's level (1..100). */
export function getPlantLevelBonuses(level: number): {
  sellPct: number;
  growthPct: number;
  extraYieldPct: number;
  statMult: number;
} {
  const l = Math.max(1, Math.min(MAX_PLANT_LEVEL, Math.floor(level))) - 1;
  return {
    sellPct: Number((l * 1.5).toFixed(1)), // +148.5% at Lv.100
    growthPct: Number((l * 0.6).toFixed(1)), // +59.4% at Lv.100
    extraYieldPct: Number((l * 0.25).toFixed(1)), // +24.75% at Lv.100
    statMult: 1 + l * 0.085, // ~9.4x stats at Lv.100
  };
}

function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export const ELEMENT_META: Record<
  BattleElement,
  { color: string; bg: string; label: string }
> = {
  Mộc: { color: '#15803d', bg: 'rgba(21,128,61,0.14)', label: 'Mộc' },
  Thủy: { color: '#0369a1', bg: 'rgba(3,105,161,0.14)', label: 'Thủy' },
  Hỏa: { color: '#dc2626', bg: 'rgba(220,38,38,0.14)', label: 'Hỏa' },
  Quang: { color: '#b45309', bg: 'rgba(217,119,6,0.16)', label: 'Quang' },
  Độc: { color: '#7e22ce', bg: 'rgba(126,34,206,0.14)', label: 'Độc' },
  Phong: { color: '#0d9488', bg: 'rgba(13,148,136,0.14)', label: 'Phong' },
  Thánh: { color: '#2563eb', bg: 'rgba(56,189,248,0.18)', label: 'Thánh' },
};

export function getPlantBattleElement(plantId: string): BattleElement {
  const def = PLANTS[plantId];
  if (!def) return 'Mộc';
  if (def.tier >= 6) return 'Thánh';
  const n = def.n.toLowerCase();
  const arch = def.variantOf || plantId;
  if (/(ớt|hỏa|phượng|lửa|nhật|dương)/.test(n) || arch === 'ot') return 'Hỏa';
  if (/(sen|súng|thủy|băng|nước|mướp|dưa|rau muống|cải xoong)/.test(n) || arch === 'lotus') return 'Thủy';
  if (/(nấm|linh chi|độc|tím|cà tím|xương rồng|đen|nhật thực)/.test(n) || arch === 'mushroom') return 'Độc';
  if (/(vàng|nắng|hướng dương|mai|cúc|hoàng kim|ánh sáng)/.test(n) || arch === 'huongduong') return 'Quang';
  if (/(tre|trúc|cọ|chuông|bồ công anh|lan|gió)/.test(n) || arch === 'bamboo' || arch === 'bell') return 'Phong';
  if (def.tier === 5) return 'Quang';
  return 'Mộc';
}

export function getPlantBattleStats(
  plantId: string,
  level: number,
  traitLevels: TraitLevels = [0, 0, 0, 0, 0, 0, 0, 0],
  bt = 0,
  evo = 0
): BattleStats {
  const def = PLANTS[plantId];
  const tier = def?.tier || 0;
  const h = hashStr(plantId);
  const { statMult } = getPlantLevelBonuses(level);
  const geneTotal = traitLevels.reduce((a, b) => a + b, 0);
  const growthFactor = statMult * (1 + tier * 0.28) * (1 + geneTotal * 0.015) * (1 + bt * 0.14 + evo * 0.18);

  const baseHp = 110 + (h % 35) + tier * 24 + traitLevels[4] * 14 + traitLevels[7] * 12;
  const baseAtk = 22 + ((h >>> 4) % 14) + tier * 8 + traitLevels[1] * 4 + traitLevels[3] * 3;
  const baseDef = 12 + ((h >>> 8) % 10) + tier * 5 + traitLevels[5] * 4 + traitLevels[6] * 3;
  const baseSpd = 65 + ((h >>> 12) % 30) + tier * 4 + traitLevels[0] * 3 + traitLevels[2] * 2;

  const hp = Math.round(baseHp * growthFactor);
  const atk = Math.round(baseAtk * growthFactor);
  const defStat = Math.round(baseDef * growthFactor);
  const spd = Math.round(baseSpd * (1 + (level - 1) * 0.006 + evo * 0.05));
  const power = Math.round(hp * 0.42 + atk * 2.8 + defStat * 2.1 + spd * 1.4);

  return { hp, atk, def: defStat, spd, power };
}

const SPECIAL_TEMPLATES: Record<BattleElement, Array<{ name: string; desc: string; powerPct: number }>> = {
  Mộc: [
    { name: 'Đại Rừng Phán Quyết', desc: 'Triệu hồi rễ cổ thụ tấn công toàn đội địch và hồi 15% HP cho bản thân.', powerPct: 195 },
    { name: 'Bão Gai Ngọc Lục', desc: 'Phóng mưa gai sắc xuyên giáp, gây sát thương lớn và trói chân 1 lượt.', powerPct: 210 },
    { name: 'Thiên Diệp Liên Trảm', desc: 'Cắt lốc lá 3 nhịp liên tiếp lên mục tiêu yếu máu nhất.', powerPct: 225 },
  ],
  Thủy: [
    { name: 'Sóng Thần Liên Hoa', desc: 'Đánh quét toàn bộ kẻ địch, làm ướt (-18% ATK) trong 2 lượt.', powerPct: 185 },
    { name: 'Băng Thủy Thanh Tẩy', desc: 'Gây sát thương Thủy cực mạnh và thanh tẩy toàn bộ hiệu ứng xấu của đội.', powerPct: 175 },
    { name: 'Thác Ngọc Bất Tận', desc: 'Dội áp lực nước lớn gây sát thương và hồi 18% HP cho đồng minh thấp máu.', powerPct: 190 },
  ],
  Hỏa: [
    { name: 'Phượng Hỏa Bùng Cháy', desc: 'Thiêu rụi toàn sân, để lại dấu ấn Thiêu Đốt 2 lượt.', powerPct: 215 },
    { name: 'Hạt Giống Hỏa Ngục', desc: 'Phát nổ nhắm mục tiêu chính kèm sát thương lan sang 2 bên.', powerPct: 235 },
    { name: 'Nắng Gắt Lò Rèn', desc: 'Tăng 25% ATK trong 1 lượt rồi giáng đòn chí mạng.', powerPct: 220 },
  ],
  Quang: [
    { name: 'Quang Hợp Thiên Đường', desc: 'Tia sáng chói lòa gây sát thương Quang toàn đội và nạp +1 Năng lượng.', powerPct: 205 },
    { name: 'Vầng Thái Dương Rực', desc: 'Giáng cột nắng cực đại bỏ qua 30% phòng thủ của đối phương.', powerPct: 230 },
    { name: 'Mùa Hoa Hoàng Kim', desc: 'Bung phấn hoa vàng vừa tấn công vừa tăng 20% Chí mạng cho cả đội.', powerPct: 185 },
  ],
  Độc: [
    { name: 'Bào Tử Hắc Ám', desc: 'Tung mây bào tử gây 2 tầng Độc kéo dài 3 lượt lên toàn đội địch.', powerPct: 175 },
    { name: 'Nhựa Độc Tê Liệt', desc: 'Rút HP đối thủ theo % máu tối đa và hồi lại 20% lượng sát thương.', powerPct: 205 },
    { name: 'Rễ Gai Hắc Dạ', desc: 'Xuyên thấu lớp khiên và khiến địch nhận thêm 20% sát thương.', powerPct: 215 },
  ],
  Phong: [
    { name: 'Cuồng Phong Trảm Diệp', desc: 'Gió xoáy tốc độ cao đánh trước lượt, gây sát thương toàn đội.', powerPct: 195 },
    { name: 'Âm Chuông Vỡ Mộng', desc: 'Sóng âm làm rối loạn thứ tự lượt, đẩy lùi thanh hành động địch 30%.', powerPct: 185 },
    { name: 'Bão Phấn Thiên Thanh', desc: 'Đánh 2 lần liên tiếp và tăng 22% SPD cho bản thân trong 2 lượt.', powerPct: 210 },
  ],
  Thánh: [
    { name: 'Vĩnh Hằng Thần Phạt', desc: 'Ánh sáng vĩnh cửu đánh toàn sân bỏ qua 40% DEF và hồi 22% HP cho cả đội.', powerPct: 250 },
    { name: 'Tinh Hà Khai Thiên', desc: 'Mở cổng tinh vân giáng sát thương cực đại, kích hoạt thêm lá chắn Thánh.', powerPct: 265 },
    { name: 'Thái Cực Luân Hồi', desc: 'Đảo ngược bất lợi, thanh tẩy toàn đội và phản đòn 260% sát thương.', powerPct: 260 },
  ],
};

const ACTIVE_TEMPLATES: Record<BattleElement, Array<{ name: string; desc: string; powerPct: number }>> = {
  Mộc: [
    { name: 'Quất Dây Leo', desc: 'Tấn công 1 kẻ địch và giảm 12% SPD trong 1 lượt.', powerPct: 120 },
    { name: 'Mũi Chồi Xuyên Phá', desc: 'Đòn đâm nhanh gây thêm 15% sát thương nếu mục tiêu còn trên 70% HP.', powerPct: 125 },
  ],
  Thủy: [
    { name: 'Giọt Sương Xuyên Thấu', desc: 'Bắn tia nước áp suất cao làm giảm 12% DEF mục tiêu.', powerPct: 118 },
    { name: 'Triều Cấp Tốc', desc: 'Đánh 1 mục tiêu và tự hồi 8% HP tối đa.', powerPct: 112 },
  ],
  Hỏa: [
    { name: 'Tia Lửa Cay Nồng', desc: 'Gây sát thương Hỏa và 55% tỉ lệ gây Thiêu Đốt 1 lượt.', powerPct: 128 },
    { name: 'Phấn Hoa Cháy', desc: 'Tấn công 1 mục tiêu kèm sát thương lan 35% cho địch kề bên.', powerPct: 116 },
  ],
  Quang: [
    { name: 'Lá Xạ Quang', desc: 'Đòn đánh chính xác cao, +15% tỉ lệ chí mạng.', powerPct: 124 },
    { name: 'Hạt Nắng Nảy', desc: 'Đánh 2 nhịp nhỏ, mỗi nhịp gây 64% ATK.', powerPct: 128 },
  ],
  Độc: [
    { name: 'Gai Nhựa Độc', desc: 'Tấn công và gắn 1 tầng Độc (mất 5% HP mỗi lượt).', powerPct: 114 },
    { name: 'Vết Cắn Nấm Đêm', desc: 'Gây sát thương thêm 25% nếu địch đang dính hiệu ứng xấu.', powerPct: 122 },
  ],
  Phong: [
    { name: 'Lưỡi Gió Lá', desc: 'Tấn công nhanh, tự tăng 10% thanh hành động sau đòn đánh.', powerPct: 122 },
    { name: 'Khúc Hát Sáo Trúc', desc: 'Đánh 1 mục tiêu và xóa 1 hiệu ứng tăng lợi của địch.', powerPct: 118 },
  ],
  Thánh: [
    { name: 'Mũi Tinh Thạch', desc: 'Đánh chuẩn xác bỏ qua 20% DEF và tích thêm năng lượng.', powerPct: 140 },
    { name: 'Tia Sáng Cực Quang', desc: 'Đánh xuyên 2 kẻ địch và giảm 10% ATK của chúng.', powerPct: 132 },
  ],
};

const PASSIVE_TEMPLATES: Array<{ name: string; desc: string }> = [
  { name: 'Rễ Bám Đất Sâu', desc: 'Tăng 12% HP tối đa và kháng 25% hiệu ứng choáng/trói.' },
  { name: 'Vỏ Cây Cứng Cáp', desc: 'Giảm 10% sát thương nhận vào khi HP dưới 50%.' },
  { name: 'Quang Hợp Siêu Tốc', desc: 'Đầu mỗi lượt tự hồi 5% HP và +15% thanh Năng lượng.' },
  { name: 'Phấn Hoa Phản Kích', desc: 'Khi bị đánh trúng, 30% tỉ lệ phản đòn 45% ATK.' },
  { name: 'Khí Chất Vương Giả', desc: 'Tăng 10% ATK cho bản thân mỗi khi đồng minh ra thẻ Kĩ năng đặc biệt.' },
  { name: 'Hạt Giống Bất Diệt', desc: 'Lần đầu HP về 0 sẽ giữ lại 1 HP và nhận lá chắn 20% HP trong 1 lượt.' },
];

const SUPPORT_TEMPLATES: Array<{ name: string; desc: string; energyCost: number; cooldown: number }> = [
  { name: 'Mưa Phùn Dịu Êm', desc: 'Hồi 16% HP cho đồng minh thấp máu nhất.', energyCost: 1, cooldown: 2 },
  { name: 'Bón Phân Thúc Lớn', desc: 'Tăng 22% ATK cho 1 thẻ đồng minh trong 2 lượt.', energyCost: 1, cooldown: 2 },
  { name: 'Lá Chắn Sương Sớm', desc: 'Tạo lá chắn bằng 18% HP tối đa cho cả đội trong 1 lượt.', energyCost: 2, cooldown: 3 },
  { name: 'Gió Mát Tăng Tốc', desc: 'Tăng 20% SPD và nạp +1 Năng lượng thẻ bài cho đồng minh.', energyCost: 1, cooldown: 3 },
  { name: 'Hương Thơm Thanh Lọc', desc: 'Xóa 1 hiệu ứng xấu khỏi cả đội và hồi nhẹ 8% HP.', energyCost: 1, cooldown: 2 },
  { name: 'Cộng Hưởng Gen', desc: 'Giảm 1 lượt hồi chiêu Kĩ năng chủ động của đồng minh kế tiếp.', energyCost: 1, cooldown: 3 },
];

const skillCache = new Map<string, [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef]>();

/**
 * Returns exactly 4 skills per plant for Phase 2 turn-based card battles:
 * [0] special (Đặc biệt), [1] active (Chủ động), [2] passive (Bị động), [3] support (Phụ)
 */
export function getPlantBattleSkills(
  plantId: string
): [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef] {
  const cached = skillCache.get(plantId);
  if (cached) return cached;

  const h = hashStr(plantId);
  const el = getPlantBattleElement(plantId);
  const spList = SPECIAL_TEMPLATES[el];
  const acList = ACTIVE_TEMPLATES[el];
  const sp = spList[h % spList.length];
  const ac = acList[(h >>> 3) % acList.length];
  const pa = PASSIVE_TEMPLATES[(h >>> 6) % PASSIVE_TEMPLATES.length];
  const su = SUPPORT_TEMPLATES[(h >>> 9) % SUPPORT_TEMPLATES.length];

  const plantName = PLANTS[plantId]?.n || plantId;
  const result: [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef] = [
    {
      kind: 'special',
      name: sp.name,
      element: el,
      energyCost: 3,
      cooldown: 4,
      powerPct: sp.powerPct,
      desc: `${sp.desc} (Tuyệt kỹ riêng của ${plantName})`,
    },
    {
      kind: 'active',
      name: ac.name,
      element: el,
      energyCost: 1,
      cooldown: 1,
      powerPct: ac.powerPct,
      desc: ac.desc,
    },
    {
      kind: 'passive',
      name: pa.name,
      element: el,
      energyCost: 0,
      cooldown: 0,
      desc: pa.desc,
    },
    {
      kind: 'support',
      name: su.name,
      element: el,
      energyCost: su.energyCost,
      cooldown: su.cooldown,
      desc: su.desc,
    },
  ];

  skillCache.set(plantId, result);
  return result;
}

export const SKILL_KIND_META: Record<
  BattleSkillDef['kind'],
  { label: string; color: string; bg: string }
> = {
  special: { label: 'Đặc biệt', color: '#b45309', bg: 'rgba(245,158,11,0.16)' },
  active: { label: 'Chủ động', color: '#dc2626', bg: 'rgba(239,68,68,0.14)' },
  passive: { label: 'Bị động', color: '#15803d', bg: 'rgba(34,197,94,0.14)' },
  support: { label: 'Phụ', color: '#0369a1', bg: 'rgba(14,165,233,0.14)' },
};

/** 8 Escalating turn-based card-battle challenges (Phase 2 roadmap). */
export const BATTLE_STAGES: BattleStageDef[] = [
  {
    id: 'stage_1',
    index: 1,
    name: 'Ải 1 · Bãi Cỏ Sớm Mai',
    biome: 'Đồng bằng nắng nhẹ',
    recommendedPower: 420,
    turnsLimit: 12,
    enemies: ['raumuong', 'xalach', 'hanh'],
    enemyLevel: 3,
    ruleText: 'Làm quen lượt rút thẻ bài, dùng Kĩ năng chủ động tích Năng lượng.',
    previewRewards: { coin: 120, essence: 25, tk: 2 },
    colorFrom: '#5fa34b',
    colorTo: '#a7d484',
  },
  {
    id: 'stage_2',
    index: 2,
    name: 'Ải 2 · Rừng Tre Gió Mát',
    biome: 'Gió nhẹ thuận lợi hệ Phong',
    recommendedPower: 1100,
    turnsLimit: 14,
    enemies: ['tre_xanh', 'truc_nhat', 'dauque'],
    enemyLevel: 10,
    ruleText: 'Cây hệ Phong nhận +15% tốc độ đánh. Ưu tiên dùng thẻ Hỗ trợ giảm giáp.',
    previewRewards: { coin: 220, essence: 45, tk: 3, boost: 1 },
    colorFrom: '#3d8b74',
    colorTo: '#86cfc2',
  },
  {
    id: 'stage_3',
    index: 3,
    name: 'Ải 3 · Đầm Nấm Sương Mù',
    biome: 'Độ ẩm cao · Ưu thế hệ Thủy & Độc',
    recommendedPower: 2200,
    turnsLimit: 15,
    enemies: ['nam_rom', 'nam_linh_chi', 'catim'],
    enemyLevel: 20,
    ruleText: 'Mỗi 3 lượt sân đấu sinh 1 tầng Độc. Cần Kĩ năng phụ thanh lọc hiệu ứng.',
    previewRewards: { coin: 360, essence: 70, tk: 4, star_sap: 1 },
    colorFrom: '#5b568a',
    colorTo: '#a79bd6',
  },
  {
    id: 'stage_4',
    index: 4,
    name: 'Ải 4 · Sa Mạc Gai Đỏ',
    biome: 'Nắng gắt · Khắc chế hệ Thủy',
    recommendedPower: 4100,
    turnsLimit: 15,
    enemies: ['xuong_rong_tai_tho', 'xuong_rong_no_hoa', 'ot'],
    enemyLevel: 32,
    ruleText: 'Kẻ địch phản 12% sát thương. Hãy canh lượt dùng Tuyệt kỹ hợp lý.',
    previewRewards: { coin: 550, essence: 110, tk: 5, ether_dew: 1 },
    colorFrom: '#c97b38',
    colorTo: '#f0b878',
  },
  {
    id: 'stage_5',
    index: 5,
    name: 'Ải 5 · Vườn Bonsai Cổ Điển',
    biome: 'Cân bằng nguyên tố',
    recommendedPower: 7200,
    turnsLimit: 16,
    enemies: ['bonsai_si', 'bonsai_tung', 'bonsai_mai_chieu'],
    enemyLevel: 48,
    ruleText: 'Địch có lá chắn đầu trận dày. Đem thẻ hệ Hỏa hoặc Thánh để xuyên giáp.',
    previewRewards: { coin: 820, essence: 160, tk: 6, universal: 1 },
    colorFrom: '#4f7a44',
    colorTo: '#94bf7e',
  },
  {
    id: 'stage_6',
    index: 6,
    name: 'Ải 6 · Đỉnh Núi Pha Lê',
    biome: 'Ánh sáng khúc xạ mạnh',
    recommendedPower: 12000,
    turnsLimit: 18,
    enemies: ['pha_le_tim', 'hoa_chuong_vang', 'sen_tim_hoang'],
    enemyLevel: 65,
    ruleText: 'Địch kích hoạt Bị động hồi 6% HP mỗi lượt. Cần dồn sát thương theo combo thẻ.',
    previewRewards: { coin: 1250, essence: 240, tk: 8, moon_dust: 1 },
    colorFrom: '#7c3aed',
    colorTo: '#c4b5fd',
  },
  {
    id: 'stage_7',
    index: 7,
    name: 'Ải 7 · Điện Thần Thoại',
    biome: 'Bão nguyên tố luân phiên',
    recommendedPower: 19500,
    turnsLimit: 20,
    enemies: ['long_phuong_hoa', 'bonsai_phuong_do', 'nam_thien_ha'],
    enemyLevel: 82,
    ruleText: 'Boss kép thi triển Tuyệt kỹ mỗi 4 lượt. Yêu cầu đội hình nâng Level 70+.',
    previewRewards: { coin: 1900, essence: 360, tk: 10, crystal_dew: 1 },
    colorFrom: '#be123c',
    colorTo: '#fda4af',
  },
  {
    id: 'stage_8',
    index: 8,
    name: 'Ải 8 · Đấu Trường Vĩnh Hằng',
    biome: 'Không gian Tinh Vân',
    recommendedPower: 30000,
    turnsLimit: 22,
    enemies: ['vh_bonsai_co_dai', 'vh_pha_le_thai_cuc', 'vh_chuong_ngoc_vu_tru'],
    enemyLevel: 100,
    ruleText: 'Thử thách tối thượng cấp 100! Đòi hỏi 3 thẻ phối hợp hoàn hảo cả 4 kĩ năng.',
    previewRewards: { coin: 3200, essence: 600, tk: 15, ancient_compost: 1, universal: 2 },
    colorFrom: '#0369a1',
    colorTo: '#7dd3fc',
  },
];
