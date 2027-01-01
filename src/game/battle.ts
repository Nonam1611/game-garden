import { PLANT_IDS, PLANTS } from './data.ts';
import type {
  BattleChapterDef,
  BattleElement,
  BattleSkillDef,
  BattleSkillKind,
  BattleStageDef,
  BattleStats,
  GameState,
  ResourceKey,
  SkillLevels,
  SkillMaterialKey,
  TraitLevels,
} from './types';

export const MAX_PLANT_LEVEL = 100;
export const MAX_SKILL_LEVEL = 10;
export const MAX_BATTLE_DECK = 3;

export const SKILL_KINDS: BattleSkillKind[] = ['special', 'active', 'passive', 'support'];

export const SKILL_KIND_TO_MAT: Record<BattleSkillKind, SkillMaterialKey> = {
  special: 'skill_special_orb',
  active: 'skill_active_blade',
  passive: 'skill_passive_root',
  support: 'skill_support_dew',
};

export function getPlantLevel(state: Pick<GameState, 'plantLv'>, plantId: string): number {
  const raw = state.plantLv?.[plantId];
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
  return Math.max(1, Math.min(MAX_PLANT_LEVEL, Math.floor(raw)));
}

export function getPlantSkillLevels(state: Pick<GameState, 'skillLv'>, plantId: string): SkillLevels {
  const raw = state.skillLv?.[plantId];
  if (!Array.isArray(raw) || raw.length !== 4) return [1, 1, 1, 1];
  return [
    Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(raw[0]) || 1))),
    Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(raw[1]) || 1))),
    Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(raw[2]) || 1))),
    Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(Number(raw[3]) || 1))),
  ];
}

export function getSkillUpgradeCost(
  kind: BattleSkillKind,
  currentLevel: number
): Partial<Record<ResourceKey, number>> | null {
  if (currentLevel >= MAX_SKILL_LEVEL) return null;
  const matKey = SKILL_KIND_TO_MAT[kind];
  const matQty = kind === 'special' ? 1 + Math.floor(currentLevel * 0.65) : 1 + Math.floor(currentLevel * 0.5);
  const coin = Math.round((30 + currentLevel * 28 + Math.pow(currentLevel, 1.45) * 14) * (kind === 'special' ? 1.25 : 1));
  const cost: Partial<Record<ResourceKey, number>> = {
    coin,
    [matKey]: matQty,
  };
  if (currentLevel >= 5) {
    cost.skill_codex = 1 + Math.floor((currentLevel - 5) / 2);
  }
  return cost;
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
    sellPct: Number((l * 1.5).toFixed(1)),
    growthPct: Number((l * 0.6).toFixed(1)),
    extraYieldPct: Number((l * 0.25).toFixed(1)),
    statMult: 1 + l * 0.085,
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

export const ELEMENT_ORDER: BattleElement[] = ['Mộc', 'Thủy', 'Hỏa', 'Phong', 'Độc', 'Quang', 'Thánh'];

/**
 * 7-Element Counter Wheel:
 * - 5-element cycle: Mộc > Thủy > Hỏa > Phong > Độc > Mộc (+30% / -20%)
 * - Higher elements: Quang counters Độc & Mộc; Thánh counters Quang & Độc (no weak vs normal elements)
 */
export const ELEMENT_COUNTERS: Record<
  BattleElement,
  { strongAgainst: BattleElement[]; weakAgainst: BattleElement[]; note: string }
> = {
  Mộc: { strongAgainst: ['Thủy'], weakAgainst: ['Độc', 'Quang'], note: 'Rễ hút nước mạnh, sợ bào tử Độc & nắng gắt Quang.' },
  Thủy: { strongAgainst: ['Hỏa'], weakAgainst: ['Mộc'], note: 'Nước dập lửa nhanh, dễ bị rễ Mộc hút cạn.' },
  Hỏa: { strongAgainst: ['Phong'], weakAgainst: ['Thủy'], note: 'Lửa gặp gió bùng dữ dội, sợ bị Thủy dập tắt.' },
  Phong: { strongAgainst: ['Độc'], weakAgainst: ['Hỏa'], note: 'Gió thổi tan mây Độc, nhưng tiếp sức cho Hỏa.' },
  Độc: { strongAgainst: ['Mộc'], weakAgainst: ['Phong', 'Quang', 'Thánh'], note: 'Bào tử ăn mòn Mộc, dễ bị Phong/Quang/Thánh thanh lọc.' },
  Quang: { strongAgainst: ['Độc', 'Mộc'], weakAgainst: ['Thánh'], note: 'Tia sáng thiêu rụi Độc và áp chế Mộc, nhường bước trước Thánh.' },
  Thánh: { strongAgainst: ['Quang', 'Độc'], weakAgainst: [], note: 'Nguyên tố Vĩnh Hằng, khắc chế Quang & Độc, không bị khắc.' },
};

export function getElementMatchup(
  attacker: BattleElement,
  defender: BattleElement
): { mult: number; status: 'advantage' | 'disadvantage' | 'neutral'; label: string } {
  const cfg = ELEMENT_COUNTERS[attacker];
  if (cfg.strongAgainst.includes(defender)) {
    return { mult: 1.3, status: 'advantage', label: 'Khắc chế (+30%)' };
  }
  if (cfg.weakAgainst.includes(defender)) {
    return { mult: 0.8, status: 'disadvantage', label: 'Bị khắc (-20%)' };
  }
  return { mult: 1, status: 'neutral', label: 'Cân bằng (100%)' };
}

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
  evo = 0,
  skillLevels: SkillLevels = [1, 1, 1, 1]
): BattleStats {
  const def = PLANTS[plantId];
  const tier = def?.tier || 0;
  const h = hashStr(plantId);
  const { statMult } = getPlantLevelBonuses(level);
  const geneTotal = traitLevels.reduce((a, b) => a + b, 0);
  const skillBonusTotal = skillLevels.reduce((a, b) => a + Math.max(0, b - 1), 0);
  const growthFactor =
    statMult *
    (1 + tier * 0.28) *
    (1 + geneTotal * 0.015) *
    (1 + bt * 0.14 + evo * 0.18) *
    (1 + skillBonusTotal * 0.025);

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

const baseSkillCache = new Map<string, [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef]>();

/**
 * Returns 4 skills scaled by optional `skillLevels` (Lv 1..10):
 * [0] special (Đặc biệt), [1] active (Chủ động), [2] passive (Bị động), [3] support (Phụ)
 */
export function getPlantBattleSkills(
  plantId: string,
  skillLevels?: SkillLevels
): [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef] {
  let base = baseSkillCache.get(plantId);
  if (!base) {
    const h = hashStr(plantId);
    const el = getPlantBattleElement(plantId);
    const spList = SPECIAL_TEMPLATES[el];
    const acList = ACTIVE_TEMPLATES[el];
    const sp = spList[h % spList.length];
    const ac = acList[(h >>> 3) % acList.length];
    const pa = PASSIVE_TEMPLATES[(h >>> 6) % PASSIVE_TEMPLATES.length];
    const su = SUPPORT_TEMPLATES[(h >>> 9) % SUPPORT_TEMPLATES.length];
    const plantName = PLANTS[plantId]?.n || plantId;

    base = [
      {
        kind: 'special',
        name: sp.name,
        element: el,
        energyCost: 3,
        cooldown: 4,
        powerPct: sp.powerPct,
        desc: `${sp.desc} (Tuyệt kỹ của ${plantName})`,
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
    baseSkillCache.set(plantId, base);
  }

  if (!skillLevels) return base;

  return [0, 1, 2, 3].map((i) => {
    const sk = base![i];
    const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, skillLevels[i] || 1));
    if (lv === 1) return sk;
    const bonusMult = 1 + (lv - 1) * 0.12;
    const cdCut = lv >= 10 && sk.cooldown > 1 ? 1 : lv >= 6 && sk.cooldown > 2 ? 1 : 0;
    return {
      ...sk,
      cooldown: Math.max(sk.kind === 'passive' ? 0 : 1, sk.cooldown - cdCut),
      powerPct: sk.powerPct ? Math.round(sk.powerPct * bonusMult) : undefined,
      desc:
        sk.kind === 'passive' || sk.kind === 'support'
          ? `${sk.desc} (+${(lv - 1) * 12}% hiệu quả ở cấp ${lv})`
          : sk.desc,
    };
  }) as [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef];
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

// --- 20 THEMED CHAPTERS × 10 STAGES = 200 STAGES! ---
export const BATTLE_CHAPTERS: BattleChapterDef[] = [
  { index: 1, name: 'Chương 1 · Đồng Bằng Sớm Mai', subtitle: 'Ải 1 – 10', colorFrom: '#5fa34b', colorTo: '#a7d484' },
  { index: 2, name: 'Chương 2 · Rừng Tre Gió Mát', subtitle: 'Ải 11 – 20', colorFrom: '#2d8a7e', colorTo: '#86cfc2' },
  { index: 3, name: 'Chương 3 · Đầm Sen & Thủy Trì', subtitle: 'Ải 21 – 30', colorFrom: '#0369a1', colorTo: '#7dd3fc' },
  { index: 4, name: 'Chương 4 · Rừng Nấm Sương Mù', subtitle: 'Ải 31 – 40', colorFrom: '#5b568a', colorTo: '#a79bd6' },
  { index: 5, name: 'Chương 5 · Sa Mạc Gai Đỏ', subtitle: 'Ải 41 – 50', colorFrom: '#c97b38', colorTo: '#f0b878' },
  { index: 6, name: 'Chương 6 · Vườn Bonsai Cổ Điển', subtitle: 'Ải 51 – 60', colorFrom: '#3f7d2e', colorTo: '#94bf7e' },
  { index: 7, name: 'Chương 7 · Đỉnh Núi Pha Lê', subtitle: 'Ải 61 – 70', colorFrom: '#7c3aed', colorTo: '#c4b5fd' },
  { index: 8, name: 'Chương 8 · Hỏa Sơn Hoàng Kim', subtitle: 'Ải 71 – 80', colorFrom: '#dc2626', colorTo: '#fbbf24' },
  { index: 9, name: 'Chương 9 · Điện Thần Thoại', subtitle: 'Ải 81 – 90', colorFrom: '#be123c', colorTo: '#fda4af' },
  { index: 10, name: 'Chương 10 · Đấu Trường Vĩnh Hằng', subtitle: 'Ải 91 – 100', colorFrom: '#0284c7', colorTo: '#bae6fd' },
  { index: 11, name: 'Chương 11 · Rừng Ngân Hà Tím', subtitle: 'Ải 101 – 110', colorFrom: '#6d28d9', colorTo: '#e879f9' },
  { index: 12, name: 'Chương 12 · Vực Băng Tuyết Cổ', subtitle: 'Ải 111 – 120', colorFrom: '#0e7490', colorTo: '#a5f3fc' },
  { index: 13, name: 'Chương 13 · Lãnh Địa Bão Cát', subtitle: 'Ải 121 – 130', colorFrom: '#b45309', colorTo: '#fde68a' },
  { index: 14, name: 'Chương 14 · Đầm Độc Hắc Ám', subtitle: 'Ải 131 – 140', colorFrom: '#4c1d95', colorTo: '#c084fc' },
  { index: 15, name: 'Chương 15 · Vườn Phượng Hoàng', subtitle: 'Ải 141 – 150', colorFrom: '#b91c1c', colorTo: '#fb923c' },
  { index: 16, name: 'Chương 16 · Pháo Đài Ngọc Bích', subtitle: 'Ải 151 – 160', colorFrom: '#047857', colorTo: '#6ee7b7' },
  { index: 17, name: 'Chương 17 · Đỉnh Sấm Sét', subtitle: 'Ải 161 – 170', colorFrom: '#1d4ed8', colorTo: '#93c5fd' },
  { index: 18, name: 'Chương 18 · Rừng Nguyên Sinh Thiêng', subtitle: 'Ải 171 – 180', colorFrom: '#15803d', colorTo: '#bef264' },
  { index: 19, name: 'Chương 19 · Thánh Điện Tinh Tú', subtitle: 'Ải 181 – 190', colorFrom: '#9f1239', colorTo: '#f9a8d4' },
  { index: 20, name: 'Chương 20 · Đỉnh Cao Thần Nông', subtitle: 'Ải 191 – 200', colorFrom: '#78350f', colorTo: '#fcd34d' },
];

const CHAPTER_BIOMES: Record<number, { biomes: string[]; rules: string[]; matCycle: SkillMaterialKey[] }> = {
  1: {
    biomes: ['Bãi cỏ nắng nhẹ', 'Luống rau ven suối', 'Vườn hoa làng quê'],
    rules: [
      'Gió êm, môi trường cân bằng giúp thử nghiệm xoay vòng 4 kĩ năng thẻ bài.',
      'Thẻ hệ Hỏa và Độc phát huy ưu thế khắc chế rõ rệt trước đội hình Mộc.',
      'Tích đủ 3 Năng lượng để tung Tuyệt kỹ đúng lượt dứt điểm.',
    ],
    matCycle: ['skill_active_blade', 'skill_passive_root', 'skill_support_dew'],
  },
  2: {
    biomes: ['Đường tre rì rào', 'Đồi trúc sương sớm', 'Hẻm gió nhiệt đới'],
    rules: [
      'Cây hệ Phong nhận +15% tốc độ đánh. Mang hệ Hỏa để khắc chế.',
      'Mỗi 3 lượt một cơn gió đẩy thanh hành động toàn sân thêm 10%.',
      'Ưu tiên dùng Kĩ năng phụ hồi phục hoặc lá chắn trước đòn liên hoàn.',
    ],
    matCycle: ['skill_active_blade', 'skill_support_dew', 'skill_passive_root'],
  },
  3: {
    biomes: ['Hồ sen tĩnh lặng', 'Đầm súng tím', 'Bến nước phù sa'],
    rules: [
      'Hệ Thủy tăng 10% lá chắn. Dùng hệ Mộc để hút năng lượng khắc chế.',
      'Mưa nhẹ liên tục giảm 10% uy lực hệ Hỏa.',
      'Cẩn trọng hiệu ứng làm ướt giảm ATK từ kẻ địch.',
    ],
    matCycle: ['skill_support_dew', 'skill_active_blade', 'skill_special_orb'],
  },
  4: {
    biomes: ['Thung lũng nấm', 'Hang mù ẩm ướt', 'Rừng linh chi'],
    rules: [
      'Mỗi 3 lượt toàn sân nhiễm 1 tầng Độc nhẹ. Hệ Phong và Quang rất lợi thế.',
      'Đối thủ ưu tiên rút máu theo lượt, nên đem thẻ thanh tẩy hoặc hồi máu.',
      'Kĩ năng bị động kháng hiệu ứng giúp giữ đội hình bền vững.',
    ],
    matCycle: ['skill_passive_root', 'skill_special_orb', 'skill_support_dew'],
  },
  5: {
    biomes: ['Cồn cát nắng gắt', 'Ốc đảo xương rồng', 'Vách đá đỏ rực'],
    rules: [
      'Kẻ địch hệ Độc & Hỏa phản lại 10% sát thương cận chiến.',
      'Nắng gắt tăng 12% chí mạng hệ Hỏa & Quang; mang hệ Thủy để áp chế.',
      'Canh thời điểm dồn Tuyệt kỹ phá nhanh lá chắn cát.',
    ],
    matCycle: ['skill_active_blade', 'skill_special_orb', 'skill_passive_root'],
  },
  6: {
    biomes: ['Sân trà bonsai', 'Cổ viên rêu xanh', 'Hiên trúc tịnh tâm'],
    rules: [
      'Đối thủ khởi đầu kèm lá chắn dày. Dùng đòn xuyên giáp để phá thế thủ.',
      'Mỗi lượt đồng minh còn đầy máu được tăng +8% DEF.',
      'Phối hợp thẻ Phụ tăng ATK rồi tung Tuyệt kỹ tạo sát thương tối đa.',
    ],
    matCycle: ['skill_passive_root', 'skill_support_dew', 'skill_codex'],
  },
  7: {
    biomes: ['Hang thạch anh', 'Vực khúc xạ ánh sáng', 'Đỉnh núi pha lê'],
    rules: [
      'Ánh sáng khúc xạ khuếch đại 15% sát thương khắc chế hệ.',
      'Địch tự hồi nhẹ 5% HP mỗi lượt — cần phối hợp combo đúng thứ tự.',
      'Thẻ có hiệu ứng xóa buff của địch rất hữu dụng tại đây.',
    ],
    matCycle: ['skill_special_orb', 'skill_codex', 'skill_active_blade'],
  },
  8: {
    biomes: ['Suối dung nham', 'Vườn phượng lửa', 'Thánh địa thái dương'],
    rules: [
      'Sức nóng gây Thiêu Đốt nhẹ mỗi 4 lượt lên thẻ thiếu khiên.',
      'Hệ Thủy khắc chế trực diện đội hình Hỏa; Quang giúp tăng tốc năng lượng.',
      'Ưu tiên nâng cấp Kĩ năng phụ thanh lọc hiệu ứng xấu.',
    ],
    matCycle: ['skill_active_blade', 'skill_special_orb', 'skill_codex'],
  },
  9: {
    biomes: ['Cổng thần thoại', 'Hành lang ngân hà', 'Điện sao rơi'],
    rules: [
      'Nguyên tố luân chuyển mỗi 2 lượt — đa dạng hệ trong 3 thẻ rất có lợi.',
      'Kẻ địch tung Tuyệt kỹ có chu kỳ rõ rệt, hãy giữ thẻ khiên đúng lượt.',
      'Cổ Ngữ Kĩ Năng rơi nhiều ở các ải trùm cuối chương.',
    ],
    matCycle: ['skill_special_orb', 'skill_codex', 'skill_support_dew'],
  },
  10: {
    biomes: ['Đảo Vĩnh Hằng', 'Vòng xoáy tinh vân', 'Ngai vàng Thái Sơ'],
    rules: [
      'Đấu trường tối thượng quy tụ các giống cây Vĩnh Hằng hệ Thánh.',
      'Không thể khắc chế hệ Thánh bằng hệ thường — hãy dựa vào phối hợp 4 kĩ năng.',
      'Mỗi chiến thắng mở khóa kho nguyên liệu kĩ năng và vật phẩm hiếm cực lớn.',
    ],
    matCycle: ['skill_codex', 'skill_special_orb', 'skill_passive_root'],
  },
  11: {
    biomes: ['Tán cây sao tím', 'Suối bụi thiên hà', 'Thung lũng cực quang'],
    rules: [
      'Ánh sao tăng cường cả đòn đánh thường lẫn phản đòn của địch.',
      'Hãy ưu tiên khống chế (Trói) kẻ nhanh nhất để hạn chế phản đòn.',
      'Khu vực mở đầu hành trình cao cấp Ải 101–200 với phần thưởng nâng cấp dày hơn.',
    ],
    matCycle: ['skill_special_orb', 'skill_active_blade', 'skill_codex'],
  },
  12: {
    biomes: ['Rừng thông tuyết', 'Hồ băng vĩnh cửu', 'Đỉnh sương giá'],
    rules: [
      'Không khí lạnh khiến địch bền bỉ hơn; dùng hệ Hỏa hoặc xuyên giáp để bẻ thủ.',
      'Giữ Năng lượng cho lượt kết liễu để tránh bị phản đòn liên tiếp.',
      'Nâng cấp Kĩ năng Bị Động giúp giảm sát thương bào mòn.',
    ],
    matCycle: ['skill_passive_root', 'skill_support_dew', 'skill_codex'],
  },
  13: {
    biomes: ['Biển cát vàng rực', 'Pháo đài đá sa thạch', 'Mắt bão nhiệt đới'],
    rules: [
      'Đội hình địch ưu tiên công nhanh và phản đòn mạnh khi chưa bị khống chế.',
      'Hệ Thủy và thẻ tạo khiên đội giúp vượt qua bão cát an toàn.',
      'Tập trung dồn sát thương hạ từng mục tiêu thay vì dàn trải.',
    ],
    matCycle: ['skill_active_blade', 'skill_special_orb', 'skill_passive_root'],
  },
  14: {
    biomes: ['Bàu độc cổ đại', 'Vườn nấm dạ quang', 'Đầm lầy sương tím'],
    rules: [
      'Mỗi 3 lượt đầm độc tung 1 tầng Độc nhẹ lên toàn đội bạn. Mang thẻ thanh tẩy!',
      'Kẻ địch hệ Độc xuất hiện dày đặc — hệ Phong và Quang sẽ phát huy tối đa.',
      'Cẩn thận cộng dồn Độc khi trận kéo dài quá 6 lượt.',
    ],
    matCycle: ['skill_passive_root', 'skill_codex', 'skill_support_dew'],
  },
  15: {
    biomes: ['Cánh đồng hoa lửa', 'Tổ phượng rực cháy', 'Tháp mặt trời đỏ'],
    rules: [
      'Địch hệ Hỏa có tỉ lệ phản đòn cao hơn — canh hồi máu giữa các đợt tấn công.',
      'Đội hình hệ Thủy tạo lợi thế +30% sát thương rõ rệt tại đây.',
      'Các ải Trùm giữa và cuối chương rơi nhiều Cổ Ngữ Kĩ Năng.',
    ],
    matCycle: ['skill_active_blade', 'skill_codex', 'skill_special_orb'],
  },
  16: {
    biomes: ['Thành ngọc cổ', 'Sân đấu lục bảo', 'Cổng tịnh thổ'],
    rules: [
      'Đối thủ khởi đầu kèm lá chắn ngọc dày. Đem thẻ xuyên giáp hoặc combo nhiều lượt.',
      'Đánh phá nhanh lớp khiên để ép địch vào thế phòng thủ bị động.',
      'Tài nguyên phòng thủ và hồi phục rơi dồi dào ở chương này.',
    ],
    matCycle: ['skill_passive_root', 'skill_support_dew', 'skill_special_orb'],
  },
  17: {
    biomes: ['Đồi sấm trắng', 'Cột thu lôi cổ', 'Tầng mây giông bão'],
    rules: [
      'Tốc độ là yếu tố quyết định — kẻ nhanh hơn sẽ kiểm soát nhịp phản đòn.',
      'Tận dụng kỹ năng tăng ATK trước khi tung Tuyệt kỹ diện rộng.',
      'Đa dạng hệ trong đội hình 3 thẻ giúp không bị hụt sát thương.',
    ],
    matCycle: ['skill_active_blade', 'skill_special_orb', 'skill_codex'],
  },
  18: {
    biomes: ['Rừng cổ thụ ngàn năm', 'Suối nguồn sự sống', 'Bãi đá rêu linh'],
    rules: [
      'Thủ lĩnh cổ thụ có lượng máu lớn cùng khả năng phản đòn khó chịu.',
      'Kiên nhẫn xoay vòng 4 kĩ năng và giữ đội hình sống sót qua các đợt bùng nổ.',
      'Thưởng Tinh chất & Vé quay tăng mạnh từ mốc Ải 171 trở đi.',
    ],
    matCycle: ['skill_support_dew', 'skill_passive_root', 'skill_codex'],
  },
  19: {
    biomes: ['Bậc thang thiên hà', 'Đền thờ chòm sao', 'Vọng đài ánh sáng'],
    rules: [
      'Tập hợp tinh hoa các loài cây bậc cao với sát thương khắc chế sắc bén.',
      'Phối hợp nhịp nhàng thẻ Hỗ trợ – Chủ động – Tuyệt kỹ để kết liễu Trùm.',
      'Tỉ lệ rơi nguyên liệu cao cấp và Phân vạn năng đạt mức gần tối đa.',
    ],
    matCycle: ['skill_special_orb', 'skill_codex', 'skill_active_blade'],
  },
  20: {
    biomes: ['Thánh địa Thần Nông', 'Cổng vĩnh sinh tối thượng', 'Đỉnh cao muôn loài'],
    rules: [
      'Chương cuối cùng (Ải 191–200) quy tụ những thủ lĩnh mạnh nhất vườn mầm.',
      'Chinh phục Ải 200 để khẳng định đội hình cây mạnh mẽ nhất toàn cõi.',
      'Phần thưởng xu, tinh chất, vé quay và Cổ Ngữ Kĩ Năng lớn nhất trò chơi.',
    ],
    matCycle: ['skill_codex', 'skill_special_orb', 'skill_passive_root'],
  },
};

function generate200Stages(): BattleStageDef[] {
  const byTier: string[][] = [[], [], [], [], [], [], []];
  for (const id of PLANT_IDS) {
    const t = Math.min(6, Math.max(0, PLANTS[id]?.tier || 0));
    byTier[t].push(id);
  }

  const pickPoolForChapter = (chapter: number): string[] => {
    if (chapter === 1) return [...byTier[0]];
    if (chapter === 2) return [...byTier[0].slice(10), ...byTier[1].slice(0, 28)];
    if (chapter === 3) return [...byTier[1]];
    if (chapter === 4) return [...byTier[1].slice(20), ...byTier[2].slice(0, 32)];
    if (chapter === 5) return [...byTier[2]];
    if (chapter === 6) return [...byTier[2].slice(20), ...byTier[3]];
    if (chapter === 7) return [...byTier[3], ...byTier[4].slice(0, 15)];
    if (chapter === 8) return [...byTier[4]];
    if (chapter === 9) return [...byTier[4].slice(12), ...byTier[5]];
    if (chapter === 10) return [...byTier[5], ...byTier[6]];
    if (chapter <= 13) return [...byTier[3], ...byTier[4], ...byTier[5]];
    if (chapter <= 16) return [...byTier[4], ...byTier[5], ...byTier[6]];
    return [...byTier[5], ...byTier[6]];
  };

  const stages: BattleStageDef[] = [];
  for (let idx = 1; idx <= 200; idx++) {
    const chapter = Math.ceil(idx / 10);
    const localIdx = ((idx - 1) % 10) + 1;
    const isBoss = localIdx === 10;
    const chDef = BATTLE_CHAPTERS[chapter - 1];
    const chMeta = CHAPTER_BIOMES[chapter];
    const pool = pickPoolForChapter(chapter);
    const len = pool.length || PLANT_IDS.length;

    const e1 = pool[(idx * 7 + chapter * 3) % len];
    let e2 = pool[(idx * 11 + localIdx * 5 + 3) % len];
    if (e2 === e1) e2 = pool[(idx * 11 + 1) % len];
    let e3 = pool[(idx * 13 + chapter * 9 + 7) % len];
    if (e3 === e1 || e3 === e2) e3 = pool[(idx * 13 + 2) % len];

    const primaryMat = chMeta.matCycle[idx % chMeta.matCycle.length];
    const previewRewards: Partial<Record<ResourceKey, number>> = {
      coin: 60 + idx * 24 + (isBoss ? 180 + chapter * 35 : 0),
      essence: 12 + Math.floor(idx * 4.5) + (isBoss ? 40 + chapter * 10 : 0),
      [primaryMat]: 1 + Math.floor(chapter / 3) + (isBoss ? 2 : 0),
    };
    if (isBoss || localIdx === 5) {
      previewRewards.tk = Math.min(16, 1 + Math.floor(chapter * 0.65) + (isBoss ? 2 : 0));
    }
    if (isBoss && chapter >= 3) {
      previewRewards.skill_codex = Math.max(1, Math.min(12, Math.floor((chapter - 1) / 2)));
    }
    if (isBoss && chapter >= 5) {
      previewRewards.universal = chapter >= 16 ? 3 : chapter >= 9 ? 2 : 1;
    }

    const stageTitle = isBoss
      ? `Trùm Ải ${idx} · Thủ Lĩnh ${PLANTS[e1].n}`
      : `Ải ${idx} · ${chMeta.biomes[(idx + localIdx) % chMeta.biomes.length]}`;

    stages.push({
      id: `stage_${idx}`,
      index: idx,
      chapter,
      name: stageTitle,
      biome: chDef.name.replace(/^Chương \d+ · /, ''),
      isBoss,
      turnsLimit: 12 + Math.min(10, Math.floor(chapter * 0.7)) + (isBoss ? 5 : 0),
      enemies: [e1, e2, e3],
      ruleText: isBoss
        ? `Ải trùm Chương ${chapter}! ${chMeta.rules[0]}`
        : chMeta.rules[idx % chMeta.rules.length],
      previewRewards,
      colorFrom: chDef.colorFrom,
      colorTo: chDef.colorTo,
    });
  }

  return stages;
}

export const BATTLE_STAGES: BattleStageDef[] = generate200Stages();
