import { PLANT_IDS, PLANTS } from './data.ts';
import type { AchievementDef, GameState, ResourceKey } from './types';

function countOwnedByTier(s: GameState, tier: number): number {
  return PLANT_IDS.filter((id) => PLANTS[id].tier === tier && Boolean(s.lv[id])).length;
}

function sumGeneLevels(s: GameState): number {
  return Object.values(s.lv).reduce(
    (sum, arr) => sum + arr.reduce((a, b) => a + b, 0),
    0
  );
}

function maxSinglePlantGenes(s: GameState): number {
  let best = 0;
  for (const arr of Object.values(s.lv)) {
    const sum = arr.reduce((a, b) => a + b, 0);
    if (sum > best) best = sum;
  }
  return best;
}

function countMaxedTraits(s: GameState): number {
  let c = 0;
  for (const arr of Object.values(s.lv)) {
    for (const v of arr) {
      if (v >= 5) c++;
    }
  }
  return c;
}

function totalDupes(s: GameState): number {
  return Object.values(s.dup).reduce((a, b) => a + b, 0);
}

function totalInvItems(s: GameState): number {
  return Object.values(s.inv).reduce((a, b) => a + b, 0);
}

function totalBooks(s: GameState): number {
  return Object.values(s.books || {}).filter(Boolean).length;
}

// Exactly 50 escalating achievements across 5 categories (10 each)
export const ACHIEVEMENTS: AchievementDef[] = [
  // --- VƯỜN (10) ---
  { id: 'ach_harvest_1', category: 'Vườn', title: 'Tay hái chăm chỉ', metric: (s) => s.stats.totalHarvest, unit: 'cây', baseTarget: 3, stepGrowth: 2, rewardBase: { coin: 25, tk: 1 } },
  { id: 'ach_water_1', category: 'Vườn', title: 'Người tưới mát', metric: (s) => s.stats.totalWater, unit: 'lần', baseTarget: 5, stepGrowth: 2, rewardBase: { water: 5, coin: 20 } },
  { id: 'ach_plots', category: 'Vườn', title: 'Mở rộng đất canh tác', metric: (s) => s.plots.length, unit: 'ô', baseTarget: 4, stepGrowth: 1.25, rewardBase: { coin: 40, tk: 1 } },
  { id: 'ach_compost', category: 'Vườn', title: 'Nghệ nhân ủ phân', metric: (s) => s.stats.totalCompost, unit: 'mẻ', baseTarget: 2, stepGrowth: 2, rewardBase: { co: 3, xuong: 3, chuoi: 3 } },
  { id: 'ach_perfect_feed', category: 'Vườn', title: 'Công thức hoàn hảo', metric: (s) => s.stats.totalPerfectFeed, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { universal: 1, coin: 30 } },
  { id: 'ach_universal_feed', category: 'Vườn', title: 'Bón phân cao cấp', metric: (s) => s.stats.totalUniversalFeed, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { universal: 1, essence: 15 } },
  { id: 'ach_boost_use', category: 'Vườn', title: 'Thúc đẩy sinh trưởng', metric: (s) => s.stats.totalBoostUsed, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { boost: 1, coin: 35 } },
  { id: 'ach_afk_hours', category: 'Vườn', title: 'Treo máy thư thái', metric: (s) => Math.floor(s.stats.totalAfkHours), unit: 'giờ', baseTarget: 2, stepGrowth: 2.2, rewardBase: { water: 8, coin: 30 } },
  { id: 'ach_auto_water', category: 'Vườn', title: 'Tưới tự động', metric: (s) => s.stats.totalAutoWater, unit: 'lần', baseTarget: 3, stepGrowth: 2.2, rewardBase: { water: 6, essence: 12 } },
  { id: 'ach_auto_harvest', category: 'Vườn', title: 'Thu hoạch tự động', metric: (s) => s.stats.totalAutoHarvest, unit: 'cây', baseTarget: 2, stepGrowth: 2.2, rewardBase: { tk: 1, coin: 40 } },

  // --- GACHA & SƯU TẦM (10) ---
  { id: 'ach_pulls', category: 'Gacha', title: 'Người quay thẻ', metric: (s) => s.totalPulls, unit: 'lượt', baseTarget: 5, stepGrowth: 2.2, rewardBase: { tk: 1, essence: 10 } },
  { id: 'ach_owned', category: 'Gacha', title: 'Nhà sưu tầm hạt giống', metric: (s) => Object.keys(s.lv).length, unit: 'loài', baseTarget: 10, stepGrowth: 1.5, rewardBase: { tk: 2, coin: 50 } },
  { id: 'ach_tier0', category: 'Gacha', title: 'Chuyên gia cây Thường', metric: (s) => countOwnedByTier(s, 0), unit: 'loài', baseTarget: 6, stepGrowth: 1.5, rewardBase: { coin: 40, tk: 1 } },
  { id: 'ach_tier1', category: 'Gacha', title: 'Chuyên gia cây Tốt', metric: (s) => countOwnedByTier(s, 1), unit: 'loài', baseTarget: 5, stepGrowth: 1.5, rewardBase: { coin: 60, tk: 1 } },
  { id: 'ach_tier2', category: 'Gacha', title: 'Chuyên gia cây Hiếm', metric: (s) => countOwnedByTier(s, 2), unit: 'loài', baseTarget: 4, stepGrowth: 1.5, rewardBase: { essence: 25, tk: 1 } },
  { id: 'ach_tier3', category: 'Gacha', title: 'Chuyên gia Sử thi', metric: (s) => countOwnedByTier(s, 3), unit: 'loài', baseTarget: 2, stepGrowth: 1.5, rewardBase: { essence: 40, tk: 2 } },
  { id: 'ach_tier4', category: 'Gacha', title: 'Thợ săn Huyền thoại', metric: (s) => countOwnedByTier(s, 4), unit: 'loài', baseTarget: 1, stepGrowth: 1.7, rewardBase: { essence: 70, tk: 2 } },
  { id: 'ach_tier5', category: 'Gacha', title: 'Truyền nhân Thần thoại', metric: (s) => countOwnedByTier(s, 5), unit: 'loài', baseTarget: 1, stepGrowth: 1.6, rewardBase: { essence: 120, tk: 3 } },
  { id: 'ach_dupes', category: 'Gacha', title: 'Kho thẻ dự trữ', metric: (s) => totalDupes(s), unit: 'thẻ', baseTarget: 5, stepGrowth: 2, rewardBase: { essence: 18, coin: 30 } },
  { id: 'ach_tickets_spent', category: 'Gacha', title: 'Tín đồ vòng quay', metric: (s) => s.stats.totalTicketsSpent, unit: 'vé', baseTarget: 10, stepGrowth: 2, rewardBase: { tk: 2, coin: 45 } },

  // --- GEN & LAI GIỐNG (10) ---
  { id: 'ach_upgrade', category: 'Gen', title: 'Bậc thầy cải tạo gen', metric: (s) => s.stats.totalUpgrade, unit: 'cấp', baseTarget: 2, stepGrowth: 2.2, rewardBase: { essence: 20, tk: 1 } },
  { id: 'ach_gene_sum', category: 'Gen', title: 'Tổng sức mạnh gen', metric: (s) => sumGeneLevels(s), unit: 'điểm', baseTarget: 5, stepGrowth: 2.2, rewardBase: { essence: 25, boost: 1 } },
  { id: 'ach_one_plant_gene', category: 'Gen', title: 'Siêu thực vật', metric: (s) => maxSinglePlantGenes(s), unit: 'cấp', baseTarget: 3, stepGrowth: 1.8, rewardBase: { tk: 2, universal: 1 } },
  { id: 'ach_max_trait', category: 'Gen', title: 'Gen thuần chủng cấp 5', metric: (s) => countMaxedTraits(s), unit: 'gen', baseTarget: 1, stepGrowth: 2, rewardBase: { tk: 2, essence: 50 } },
  { id: 'ach_breed', category: 'Gen', title: 'Kỹ sư lai giống', metric: (s) => s.stats.totalBreed, unit: 'lần', baseTarget: 1, stepGrowth: 2.2, rewardBase: { tk: 1, essence: 20 } },
  { id: 'ach_recipes', category: 'Gen', title: 'Khám phá công thức ẩn', metric: (s) => s.discoveredRecipes.length, unit: 'ct', baseTarget: 1, stepGrowth: 2, rewardBase: { tk: 2, essence: 35 } },
  { id: 'ach_recycle', category: 'Gen', title: 'Tái chế tinh chất', metric: (s) => s.stats.totalRecycle, unit: 'thẻ', baseTarget: 2, stepGrowth: 2, rewardBase: { essence: 25, coin: 25 } },
  { id: 'ach_essence', category: 'Gen', title: 'Nhà giả kim thực vật', metric: (s) => s.stats.totalEssenceEarned, unit: 'tc', baseTarget: 50, stepGrowth: 2.3, rewardBase: { tk: 2, boost: 1 } },
  { id: 'ach_breed_history', category: 'Gen', title: 'Nhật ký lai tạo', metric: (s) => s.breedHistory.length, unit: 'mẫu', baseTarget: 2, stepGrowth: 2, rewardBase: { coin: 40, water: 6 } },
  { id: 'ach_dominant_master', category: 'Gen', title: 'Tinh hoa di truyền', metric: (s) => Object.values(s.lv).reduce((acc, a) => acc + a[0] + a[1] + a[2] + a[3], 0), unit: 'cấp', baseTarget: 3, stepGrowth: 2.1, rewardBase: { tk: 1, universal: 1 } },

  // --- KINH TẾ & CHỢ QUÊ (10) ---
  { id: 'ach_coin_earned', category: 'Kinh tế', title: 'Thương gia xanh', metric: (s) => s.stats.totalCoinEarned, unit: 'xu', baseTarget: 150, stepGrowth: 2.4, rewardBase: { tk: 1, coin: 50 } },
  { id: 'ach_sold', category: 'Kinh tế', title: 'Quầy hàng đắt khách', metric: (s) => s.stats.totalSold, unit: 'món', baseTarget: 3, stepGrowth: 2.2, rewardBase: { coin: 35, co: 2, xuong: 2, chuoi: 2 } },
  { id: 'ach_orders', category: 'Kinh tế', title: 'Đối tác tin cậy', metric: (s) => s.stats.totalOrders, unit: 'đơn', baseTarget: 1, stepGrowth: 2.2, rewardBase: { tk: 1, essence: 20 } },
  { id: 'ach_shop', category: 'Kinh tế', title: 'Khách quen cửa hàng', metric: (s) => s.stats.totalShopBuys, unit: 'lần', baseTarget: 2, stepGrowth: 2.2, rewardBase: { coin: 40, water: 5 } },
  { id: 'ach_books', category: 'Kinh tế', title: 'Học giả làm vườn', metric: (s) => totalBooks(s), unit: 'cuốn', baseTarget: 1, stepGrowth: 1.5, rewardBase: { tk: 2, essence: 30 } },
  { id: 'ach_balance', category: 'Kinh tế', title: 'Tích lũy tài sản', metric: (s) => s.coin, unit: 'xu', baseTarget: 200, stepGrowth: 2.5, rewardBase: { tk: 2, boost: 1 } },
  { id: 'ach_inventory', category: 'Kinh tế', title: 'Giỏ nông sản đầy', metric: (s) => totalInvItems(s), unit: 'món', baseTarget: 5, stepGrowth: 2, rewardBase: { coin: 45, universal: 1 } },
  { id: 'ach_water_stock', category: 'Kinh tế', title: 'Bể nước dồi dào', metric: (s) => s.water, unit: 'giọt', baseTarget: 25, stepGrowth: 2, rewardBase: { coin: 30, tk: 1 } },
  { id: 'ach_tk_stock', category: 'Kinh tế', title: 'Kho vé rủng rỉnh', metric: (s) => s.tk, unit: 'vé', baseTarget: 12, stepGrowth: 1.8, rewardBase: { essence: 25, coin: 40 } },
  { id: 'ach_mat_stock', category: 'Kinh tế', title: 'Kho phân hữu cơ', metric: (s) => s.m.co + s.m.xuong + s.m.chuoi, unit: 'phần', baseTarget: 20, stepGrowth: 2, rewardBase: { universal: 1, coin: 35 } },

  // --- NHIỆM VỤ & GIẢI ĐỐ (10) ---
  { id: 'ach_checkin', category: 'Nhiệm vụ', title: 'Chăm chỉ mỗi ngày', metric: (s) => s.stats.totalCheckins, unit: 'ngày', baseTarget: 1, stepGrowth: 2.2, rewardBase: { tk: 1, coin: 30 } },
  { id: 'ach_streak', category: 'Nhiệm vụ', title: 'Chuỗi đăng nhập bền', metric: (s) => s.stats.maxStreak, unit: 'ngày', baseTarget: 3, stepGrowth: 1.8, rewardBase: { tk: 2, boost: 1 } },
  { id: 'ach_quiz', category: 'Nhiệm vụ', title: 'Trí tuệ thực vật', metric: (s) => s.stats.totalQuizRight, unit: 'câu', baseTarget: 1, stepGrowth: 2, rewardBase: { water: 5, coin: 30 } },
  { id: 'ach_bug', category: 'Nhiệm vụ', title: 'Người bảo vệ lá xanh', metric: (s) => s.stats.totalBugTasks, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { xuong: 3, chuoi: 3 } },
  { id: 'ach_weed', category: 'Nhiệm vụ', title: 'Làm cỏ sạch bóng', metric: (s) => s.stats.totalWeedTasks, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { co: 4, coin: 20 } },
  { id: 'ach_well', category: 'Nhiệm vụ', title: 'Kéo gàu giếng sâu', metric: (s) => s.stats.totalWellTasks, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { water: 8, coin: 20 } },
  { id: 'ach_mem', category: 'Nhiệm vụ', title: 'Trí nhớ siêu phàm', metric: (s) => s.stats.totalMemoryWin, unit: 'ván', baseTarget: 1, stepGrowth: 2, rewardBase: { tk: 1, essence: 15 } },
  { id: 'ach_riddle', category: 'Nhiệm vụ', title: 'Bậc thầy nhìn bóng', metric: (s) => s.stats.totalRiddleRight, unit: 'câu', baseTarget: 2, stepGrowth: 2, rewardBase: { water: 6, coin: 35 } },
  { id: 'ach_npk', category: 'Nhiệm vụ', title: 'Chuyên gia tỉ lệ NPK', metric: (s) => s.stats.totalNpkRight, unit: 'câu', baseTarget: 2, stepGrowth: 2, rewardBase: { co: 2, xuong: 2, chuoi: 2 } },
  { id: 'ach_pstreak', category: 'Nhiệm vụ', title: 'Chuỗi giải đố thần tốc', metric: (s) => s.stats.maxPuzzleStreak, unit: 'câu', baseTarget: 3, stepGrowth: 1.8, rewardBase: { tk: 2, universal: 1 } },

  // --- TIẾN HOÁ & VĨNH HẰNG (16) ---
  { id: 'ach_tier6', category: 'Tiến hoá', title: 'Người giữ giống Vĩnh Hằng', metric: (s) => countOwnedByTier(s, 6), unit: 'loài', baseTarget: 1, stepGrowth: 1.6, rewardBase: { tk: 5, ether_dew: 1, essence: 150 } },
  { id: 'ach_owned_200', category: 'Tiến hoá', title: 'Đại bách khoa thực vật', metric: (s) => Object.keys(s.lv).length, unit: 'loài', baseTarget: 120, stepGrowth: 1.35, rewardBase: { tk: 4, star_sap: 2, chrono_shard: 1 } },
  { id: 'ach_shard_earn', category: 'Tiến hoá', title: 'Thợ gom mảnh thẻ', metric: (s) => s.stats.totalShardsEarned || 0, unit: 'mảnh', baseTarget: 4, stepGrowth: 2.1, rewardBase: { tk: 2, essence: 35 } },
  { id: 'ach_shard_craft', category: 'Tiến hoá', title: 'Bậc thầy ghép thẻ', metric: (s) => s.stats.totalShardsCrafted || 0, unit: 'thẻ', baseTarget: 1, stepGrowth: 2, rewardBase: { tk: 3, star_sap: 1 } },
  { id: 'ach_gene_40', category: 'Tiến hoá', title: 'Hoàn mỹ gen 40/40', metric: (s) => Object.values(s.lv).filter((arr) => arr.reduce((a, b) => a + b, 0) >= 40).length, unit: 'loài', baseTarget: 1, stepGrowth: 1.8, rewardBase: { star_sap: 2, chrono_shard: 1, essence: 80 } },
  { id: 'ach_breakthrough', category: 'Tiến hoá', title: 'Khai mở Đột phá', metric: (s) => s.stats.totalBreakthrough || 0, unit: 'lần', baseTarget: 1, stepGrowth: 2, rewardBase: { star_sap: 2, tk: 2, coin: 120 } },
  { id: 'ach_bt_max', category: 'Tiến hoá', title: 'Đỉnh cao 3 lần Đột phá', metric: (s) => Object.values(s.breakthrough || {}).filter((v) => v >= 3).length, unit: 'loài', baseTarget: 1, stepGrowth: 1.8, rewardBase: { chrono_shard: 2, ether_dew: 1, tk: 3 } },
  { id: 'ach_evolution', category: 'Tiến hoá', title: 'Ánh sao Tiến hoá', metric: (s) => s.stats.totalEvolution || 0, unit: 'sao', baseTarget: 1, stepGrowth: 2, rewardBase: { tk: 3, ether_dew: 1, coin: 180 } },
  { id: 'ach_evo_3star', category: 'Tiến hoá', title: 'Thẻ cây 3 sao', metric: (s) => Object.values(s.evolution || {}).filter((v) => v >= 3).length, unit: 'loài', baseTarget: 1, stepGrowth: 1.8, rewardBase: { ether_dew: 2, tk: 4 } },
  { id: 'ach_evo_5star', category: 'Tiến hoá', title: 'Huyền thoại 5 sao', metric: (s) => Object.values(s.evolution || {}).filter((v) => v >= 5).length, unit: 'loài', baseTarget: 1, stepGrowth: 1.6, rewardBase: { ether_dew: 3, chrono_shard: 3, tk: 6 } },
  { id: 'ach_special_fert', category: 'Tiến hoá', title: 'Kỹ sư phân bón đa hệ', metric: (s) => s.stats.totalSpecialFertUsed || 0, unit: 'lần', baseTarget: 2, stepGrowth: 2.1, rewardBase: { mineral_dust: 3, star_sap: 1 } },
  { id: 'ach_compat_harvest', category: 'Tiến hoá', title: 'Thuận thiên thời tiết', metric: (s) => s.stats.totalCompatHarvest || 0, unit: 'cây', baseTarget: 3, stepGrowth: 2, rewardBase: { coin: 70, mineral_dust: 2, star_sap: 1 } },
  { id: 'ach_plot_12', category: 'Tiến hoá', title: 'Trang trại 12 luống đất', metric: (s) => s.plots.length, unit: 'ô', baseTarget: 10, stepGrowth: 1.15, rewardBase: { tk: 3, coin: 160, star_sap: 2 } },
  { id: 'ach_legacy_count', category: 'Tiến hoá', title: 'Bảo tàng Cây Di Sản', metric: (s) => (s.legacyPlants || []).length, unit: 'cây', baseTarget: 1, stepGrowth: 1.7, rewardBase: { ether_dew: 1, tk: 3, essence: 90 } },
  { id: 'ach_restore_zones', category: 'Tiến hoá', title: 'Người giải cứu hệ sinh thái', metric: (s) => (s.restorationDone || []).length, unit: 'vùng', baseTarget: 1, stepGrowth: 1.6, rewardBase: { star_sap: 2, chrono_shard: 1, tk: 3 } },
  { id: 'ach_exhibition_trophy', category: 'Tiến hoá', title: 'Quán quân hội chợ', metric: (s) => s.exhibition?.trophies || 0, unit: 'cúp', baseTarget: 1, stepGrowth: 2, rewardBase: { chrono_shard: 2, tk: 3, coin: 200 } },
];

export function getAchievementTarget(def: AchievementDef, tierDone: number): number {
  return Math.max(tierDone + 1, Math.round(def.baseTarget * Math.pow(def.stepGrowth, tierDone)));
}

export function getAchievementReward(
  def: AchievementDef,
  tierDone: number
): Partial<Record<ResourceKey, number>> {
  const mult = 1 + tierDone * 0.5;
  const out: Partial<Record<ResourceKey, number>> = {};
  for (const [k, v] of Object.entries(def.rewardBase)) {
    out[k as ResourceKey] = Math.max(1, Math.round((v || 0) * mult));
  }
  return out;
}
