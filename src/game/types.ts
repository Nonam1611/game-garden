export type MaterialKey = 'co' | 'xuong' | 'chuoi';

export type ResourceKey = 'coin' | 'tk' | 'water' | 'essence' | 'universal' | 'boost' | MaterialKey;

export type WeatherKey = 'nang' | 'may' | 'mua' | 'gat';

export type ViewKey =
  | 'home'
  | 'garden'
  | 'seeds'
  | 'plant'
  | 'task'
  | 'puzzle'
  | 'mix'
  | 'book'
  | 'gacha'
  | 'market'
  | 'shop'
  | 'gene'
  | 'guide'
  | 'help';

export interface AuthIdentity {
  provider: 'google' | 'local';
  uid: string;
  displayName: string;
  email: string;
  getAuthToken: () => Promise<string>;
}

export interface PlantDef {
  id: string;
  n: string;
  e: string;
  days: number;
  water: number; // moisture loss multiplier
  mix: Record<MaterialKey, number>;
  tip: string;
  tier: number; // 0..5
  variantOf?: string;
  variantColor?: string;
  variantSwaps?: Array<[string, string]>;
}

export interface TierDef {
  index: number;
  name: string;
  color: string;
  bgSoft: string;
  rate: number; // percentage
  basePrice: number;
  sellBonusDrop: number; // chance (%) of dropping a gacha ticket on sale
  recycleEssence: number; // essence earned when recycling 1 duplicate
}

export interface TraitDef {
  index: number;
  name: string;
  geneType: 'trội' | 'lặn';
  code: string;
  effectPerLevel: string;
  summary: string;
  bonusPercent: number;
}

export type ThreatKey =
  | 'sau_la'
  | 'rep_sap'
  | 'nam_moc'
  | 'dao_on'
  | 'bo_tri'
  | 'thoi_re';

export type HelperKey =
  | 'giun_dat'
  | 'chim_se'
  | 'bo_rua'
  | 'ong_mat'
  | 'ech_xanh'
  | 'cu_meo';

export interface ThreatDef {
  id: ThreatKey;
  name: string;
  kind: 'Sâu bệnh' | 'Dịch bệnh';
  color: string;
  healthDrainPerHour: number;
  growthPenalty: number; // multiplier while active (0..1)
  cureCostCoin: number;
  counterHelpers: HelperKey[];
  desc: string;
}

export interface HelperDef {
  id: HelperKey;
  name: string;
  role: string;
  costCoin: number;
  maxCount: number;
  growthBonusPct: number;
  moistSavePct: number;
  counters: ThreatKey[];
  desc: string;
}

export interface PlotThreatState {
  id: ThreatKey;
  severity: number; // 1..3
  since: number; // game hour
}

export interface PlotState {
  id: string;
  growth: number; // in days
  health: number; // 0..5
  moist: number; // 0..100
  fed: number; // S.t when last fed
  threat?: PlotThreatState | null;
}

export interface CompostBag {
  id: string;
  r: Record<MaterialKey, number>;
  ready: number; // S.t when ready
}

export interface PullResult {
  id: string;
  isNew: boolean;
  tier: number;
  featured?: boolean;
  ts: number;
}

export interface MarketOrder {
  id: string;
  npc: string;
  needs: Array<{ id: string; qty: number }>;
  reward: Partial<Record<ResourceKey, number>>;
  claimed: boolean;
}

export interface DailyState {
  quiz?: boolean;
  bug?: boolean;
  weed?: boolean;
  well?: boolean;
  mem?: boolean;
  riddle?: boolean;
  npk?: boolean;
  checkin?: boolean;
  claimedHarvest?: boolean;
  claimedRoll?: boolean;
  claimedSell?: boolean;
  claimedMix?: boolean;
  harvestCount?: number;
  rollCount?: number;
  sellCount?: number;
  mixCount?: number;
  breedCount?: number;
}

export interface WeeklyState {
  harvest?: number;
  water?: number;
  roll?: number;
  sell?: number;
  breed?: number;
  mix?: number;
  upgrade?: number;
  orders?: number;
  claimed?: Record<string, boolean>;
}

export interface LifetimeStats {
  totalHarvest: number;
  totalWater: number;
  totalCoinEarned: number;
  totalSold: number;
  totalOrders: number;
  totalCompost: number;
  totalPerfectFeed: number;
  totalUniversalFeed: number;
  totalBoostUsed: number;
  totalBreed: number;
  totalUpgrade: number;
  totalRecycle: number;
  totalQuizRight: number;
  totalMemoryWin: number;
  totalRiddleRight: number;
  totalNpkRight: number;
  totalBugTasks: number;
  totalWeedTasks: number;
  totalWellTasks: number;
  totalCheckins: number;
  totalAfkHours: number;
  totalAutoWater: number;
  totalAutoHarvest: number;
  totalShopBuys: number;
  totalTicketsSpent: number;
  totalEssenceEarned: number;
  maxStreak: number;
  maxPuzzleStreak: number;
  totalDaysPlayed: number;
  totalThreatsCured?: number;
}

export interface AfkState {
  enabled: boolean;
  autoWater: boolean;
  autoHarvest: boolean;
  autoReplant: boolean;
  startedAt: number; // real ms timestamp
}

export interface AfkSummary {
  hoursElapsed: number;
  autoWatered: number;
  autoHarvested: number;
  ticketsEarned: number;
}

export interface CareBookDef {
  id: 'water_weather' | 'npk_compost' | 'genetics_breed';
  title: string;
  subtitle: string;
  price: number;
  desc: string;
}

export interface CrossbreedRecord {
  parentA: string;
  parentB: string;
  resultId: string;
  isNew: boolean;
  isRecipe: boolean;
  ts: number;
}

export interface ShopItem {
  id: string;
  category: 'tickets' | 'care' | 'materials' | 'exchange';
  name: string;
  desc: string;
  cost: Partial<Record<ResourceKey, number>>;
  gain: Partial<Record<ResourceKey, number>>;
  mysteryBox?: 'good_rare' | 'epic_plus';
}

export type TraitLevels = [number, number, number, number, number, number, number, number];

export interface AchievementDef {
  id: string;
  category: 'Vườn' | 'Gacha' | 'Gen' | 'Kinh tế' | 'Nhiệm vụ';
  title: string;
  metric: (state: GameState) => number;
  unit: string;
  baseTarget: number;
  stepGrowth: number; // target multiplier per escalation tier
  rewardBase: Partial<Record<ResourceKey, number>>;
}

export interface WeeklyQuestDef {
  id: keyof Omit<WeeklyState, 'claimed'>;
  title: string;
  target: number;
  reward: Partial<Record<ResourceKey, number>>;
}

export interface GameState {
  version: number;
  t: number; // game hours
  last: number; // real timestamp ms
  fast: boolean;
  water: number;
  coin: number;
  tk: number;
  essence: number;
  universal: number;
  boost: number;
  m: Record<MaterialKey, number>;
  bags: CompostBag[];
  plots: Array<PlotState | null>;
  done: DailyState;
  weekly: WeeklyState;
  week: number;
  stats: LifetimeStats;
  achClaimed: Record<string, number>; // achievement id -> completed tier count
  books: Record<CareBookDef['id'], boolean>; // purchased care guide books
  helpers: Record<HelperKey, number>; // adopted companion species
  autoWaterActive: Record<string, boolean>; // plot index -> currently filling from <30% until >90%
  afk: AfkState;
  day: number;
  streak: number;
  lastCheckinDay: number;
  got: Record<string, number>;
  lv: Record<string, TraitLevels>; // 8 traits (0..5)
  dup: Record<string, number>;
  inv: Record<string, number>;
  pityRare: number;
  pityEpic: number;
  pityLeg: number;
  totalPulls: number;
  pullHistory: PullResult[];
  orders: MarketOrder[];
  ordersDay: number;
  discoveredRecipes: string[];
  breedHistory: CrossbreedRecord[];
  puzzleStreak: number;
  sound: boolean;
  theme: 'light' | 'dark';
}
