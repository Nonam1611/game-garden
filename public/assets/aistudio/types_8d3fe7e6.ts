export type MaterialKey = 'co' | 'xuong' | 'chuoi';

export type MutationItemKey = 'moon_dust' | 'crystal_dew' | 'ancient_compost';

export type SpecialMaterialKey = 'star_sap' | 'chrono_shard' | 'ether_dew' | 'mineral_dust';

export type SkillMaterialKey =
  | 'skill_special_orb'
  | 'skill_active_blade'
  | 'skill_passive_root'
  | 'skill_support_dew'
  | 'skill_codex';

export type FertilizerKey = 'chem_fast' | 'bio_shield' | 'mineral_gold' | 'organic_prime';

export type ResourceKey =
  | 'coin'
  | 'tk'
  | 'water'
  | 'essence'
  | 'universal'
  | 'boost'
  | MaterialKey
  | MutationItemKey
  | SpecialMaterialKey
  | SkillMaterialKey
  | FertilizerKey;

export type WeatherKey =
  | 'nang'
  | 'nang_nhe'
  | 'may'
  | 'gio_mat'
  | 'suong_mu'
  | 'mua_nhe'
  | 'mua'
  | 'gat';

export type WeatherCompatLevel = 'ideal' | 'good' | 'normal' | 'harsh';

export type MutationKey = 'none' | 'luminous' | 'crystal' | 'ancient';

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
  | 'seed_market'
  | 'exhibition'
  | 'sanctuary'
  | 'battle'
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
  tier: number; // 0..6 (6 = Vĩnh Hằng)
  preferredWeathers?: WeatherKey[];
  harshWeathers?: WeatherKey[];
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
  | 'buom_phan'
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
  specimenId?: string;
  mutation?: MutationKey;
  leafHue?: number;
}

export interface CompostBag {
  id: string;
  r: Record<MaterialKey, number>;
  ready: number; // S.t when ready
  kind?: 'npk' | FertilizerKey;
  label?: string;
}

export interface FertilizerDef {
  id: FertilizerKey;
  name: string;
  category: 'Hoá học' | 'Sinh học' | 'Khoáng vi lượng' | 'Hữu cơ đặc biệt';
  color: string;
  fermentHours: number;
  growthDays: number;
  healthGain: number;
  moistBonus: number;
  cureThreat?: boolean;
  dropBonusPct: number;
  cost: Partial<Record<ResourceKey, number>>;
  desc: string;
}

export interface SpecialTraitDef {
  id: string;
  name: string;
  short: string;
  color: string;
  desc: string;
  growthPct: number;
  sellPct: number;
  moistSavePct: number;
  dropPct: number;
  healthResistPct: number;
}

export interface PullResult {
  id: string;
  isNew: boolean;
  tier: number;
  featured?: boolean;
  isShard?: boolean;
  shardCount?: number;
  shardTotal?: number;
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
  shardCraftCount?: number;
  fertUseCount?: number;
  compatPlantCount?: number;
  claimedCraft?: boolean;
  claimedCompat?: boolean;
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
  shards?: number;
  specialFert?: number;
  breakthrough?: number;
  claimed?: Record<string, boolean>;
}

export interface LifetimeStats {
  firstDay?: number;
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
  totalShardsEarned?: number;
  totalShardsCrafted?: number;
  totalBreakthrough?: number;
  totalEvolution?: number;
  totalSpecialFertUsed?: number;
  totalCompatHarvest?: number;
  battleCleared?: number[];
  battleWins?: number;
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
  mutation?: MutationKey;
  specimenId?: string;
  environment?: string;
}

export interface MutationDef {
  id: MutationKey;
  name: string;
  short: string;
  triggerItem?: MutationItemKey;
  envLabel: string;
  color: string;
  priceMult: number;
  exhibitionBonus: number;
  desc: string;
}

export interface PlantSpecimen {
  id: string;
  speciesId: string;
  nickname: string;
  generation: number; // 1 = F1, 2 = F2...
  parentAId?: string;
  parentBId?: string;
  parentASpecies: string;
  parentBSpecies: string;
  breederName: string;
  mutation: MutationKey;
  leafHue: number; // -120..120 hue shift from gene grafting
  traits: TraitLevels;
  purity: number; // 0..100
  mutationRate: number; // 0..100
  environment: string;
  createdAt: number;
  isLegacy?: boolean;
  listed?: boolean;
  inAuction?: boolean;
}

export interface GeneExtract {
  id: string;
  sourceSpecies: string;
  sourceName: string;
  kind: 'trait' | 'mutation' | 'leaf_tint';
  traitIdx?: number;
  mutation?: MutationKey;
  leafHue?: number;
  power: number; // 1..5
  createdAt: number;
}

export interface SeedListing {
  id: string;
  sellerName: string;
  isPlayer: boolean;
  specimen: PlantSpecimen;
  price: number;
  createdDay: number;
  sold?: boolean;
  soldCoin?: number;
}

export interface ExhibitionTheme {
  id: string;
  title: string;
  desc: string;
  focusLabel: string;
}

export interface ExhibitionEntry {
  rank: number;
  ownerName: string;
  plantName: string;
  speciesId: string;
  mutation: MutationKey;
  generation: number;
  score: number;
  isPlayer: boolean;
}

export interface AuctionBid {
  bidder: string;
  amount: number;
  note: string;
}

export interface AuctionState {
  specimenId: string;
  currentBid: number;
  round: number;
  maxRounds: number;
  highestBidder: string;
  bids: AuctionBid[];
  status: 'active' | 'closed';
}

export interface ExhibitionState {
  day: number;
  themeId: string;
  enteredToday: boolean;
  lastEntries: ExhibitionEntry[];
  lastRank?: number;
  trophies: number;
  auction: AuctionState | null;
}

export interface LegacyPlantEntry {
  id: string;
  specimenId?: string;
  speciesId: string;
  name: string;
  generation: number;
  mutation: MutationKey;
  leafHue: number;
  breederName: string;
  buffKind: 'growth' | 'mutation' | 'moist' | 'sell' | 'resist';
  buffValue: number; // percentage
  archivedAt: number;
}

export interface RestorationZoneDef {
  id: string;
  title: string;
  botanist: string;
  story: string;
  requirementLabel: string;
  minTraitIdx?: number;
  minTraitLevel?: number;
  requiredMutation?: MutationKey;
  minPurity?: number;
  minTier?: number;
  reward: Partial<Record<ResourceKey, number>>;
  colorFrom: string;
  colorTo: string;
  doneFrom: string;
  doneTo: string;
}

export interface ShopItem {
  id: string;
  category: 'tickets' | 'care' | 'materials' | 'mutation' | 'exchange';
  name: string;
  desc: string;
  cost: Partial<Record<ResourceKey, number>>;
  gain: Partial<Record<ResourceKey, number>>;
  mysteryBox?: 'good_rare' | 'epic_plus';
}

export type TraitLevels = [number, number, number, number, number, number, number, number];

export interface AchievementDef {
  id: string;
  category: 'Vườn' | 'Gacha' | 'Gen' | 'Kinh tế' | 'Nhiệm vụ' | 'Tiến hoá';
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

export interface CheckinRewardDef {
  day: number; // 1..30
  label?: string;
  milestone?: boolean;
  mythic?: boolean;
  rewards: Partial<Record<ResourceKey, number>>;
}

export type BattleSkillKind = 'special' | 'active' | 'passive' | 'support';

export type BattleElement = 'Mộc' | 'Thủy' | 'Hỏa' | 'Quang' | 'Độc' | 'Phong' | 'Thánh';

export interface BattleSkillDef {
  kind: BattleSkillKind;
  name: string;
  element: BattleElement;
  energyCost: number; // 0 for passive
  cooldown: number; // turns, 0 for passive
  desc: string;
  powerPct?: number;
}

export interface BattleStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  power: number;
}

export type SkillLevels = [number, number, number, number]; // Lv 1..10 for [special, active, passive, support]

export interface BattleStageDef {
  id: string;
  index: number; // 1..100
  chapter: number; // 1..10
  name: string;
  biome: string;
  isBoss?: boolean;
  turnsLimit: number;
  enemies: string[]; // plantIds
  ruleText: string;
  previewRewards: Partial<Record<ResourceKey, number>>;
  colorFrom: string;
  colorTo: string;
}

export interface BattleChapterDef {
  index: number; // 1..10
  name: string;
  subtitle: string;
  colorFrom: string;
  colorTo: string;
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
  // Extended genetics, marketplace, exhibition & long-term goals
  mutationItems: Record<MutationItemKey, number>;
  specimens: PlantSpecimen[];
  geneExtracts: GeneExtract[];
  seedListings: SeedListing[];
  npcSeedOffers: SeedListing[];
  seedShopDay: number;
  exhibition: ExhibitionState;
  legacyPlants: LegacyPlantEntry[];
  restorationDone: string[];
  // Breakthrough, Evolution, Shards & Specialized Fertilizers
  shards: Record<string, number>; // speciesId -> shard count (4 = craft 1 full card)
  breakthrough: Record<string, number>; // speciesId -> 0..3 breakthroughs after genes 40/40
  evolution: Record<string, number>; // speciesId -> 0..5 stars (requires breakthrough === 3)
  specialTraits: Record<string, string>; // speciesId -> SpecialTraitDef.id
  specialMats: Record<SpecialMaterialKey, number>;
  fertilizers: Record<FertilizerKey, number>;
  // Plant Leveling (Max 100) & Battle Mode Prep (Phase 2)
  plantLv: Record<string, number>;
  battleDeck: string[];
  skillMats: Record<SkillMaterialKey, number>;
  skillLv: Record<string, SkillLevels>;
}
