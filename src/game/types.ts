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
  | 'research'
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
  // P1 EcoSystem Engine (optional for seamless backward compatibility)
  eco?: EcoSystemState;
}

// --- P1 EcoSystem Engine Types ---
export type SeasonKey = 'spring' | 'summer' | 'autumn' | 'winter';

export type SoilTypeKey = 'alluvial' | 'loam' | 'sandy' | 'clay' | 'humus';

export type ExpandedWeatherKey =
  | 'sunny'
  | 'cloudy'
  | 'light_rain'
  | 'heavy_rain'
  | 'thunderstorm'
  | 'heatwave'
  | 'cold_wave'
  | 'fog';

export type CompatibilityTier = 'ideal' | 'good' | 'average' | 'unfavorable' | 'harsh';

export interface SeasonParameters {
  name: string;
  shortName: string;
  tempOffset: number; // °C offset from base
  humidityOffset: number; // %
  sunlightOffset: number; // %
  rainfallMult: number;
  windMult: number;
  growthBias: number; // mild seasonal modifier
  desc: string;
  accentColor: string;
}

export interface EnvironmentConfig {
  seasonDurationDays: number;
  seasonsPerYear: number;
  baseTemperatureC: number;
  baseHumidityPct: number;
  baseSunlightPct: number;
  autoWaterStartPct: number;
  autoWaterStopPct: number;
  waterlogThresholdPct: number;
  waterlogMinHours: number;
  maxCatchUpHours: number;
  migrationGraceHours: number;
  minEnvGrowthMult: number;
  maxEnvGrowthMult: number;
  soilDepletionPerDay: { n: number; p: number; k: number; om: number };
  restingRecoveryPerDay: { n: number; p: number; k: number; om: number; fertility: number };
  seasonParameters: Record<SeasonKey, SeasonParameters>;
}

export interface SeasonState {
  id: SeasonKey;
  name: string;
  shortName: string;
  yearNumber: number;
  dayInYear: number; // 1..28
  dayInSeason: number; // 1..7
  daysUntilNextSeason: number;
  hoursUntilNextSeason: number;
  summary: string;
  accentColor: string;
}

export interface EnvironmentState {
  currentSeason: SeasonState;
  currentWeather: WeatherKey;
  weatherCondition: ExpandedWeatherKey;
  weatherName: string;
  currentTemperature: number; // °C
  humidity: number; // 0..100 %
  sunlight: number; // 0..100 %
  rainfall: number; // mm/h equivalent
  windSpeed: number; // km/h
  evaporation: number; // normalized 0..10 index
  isNight: boolean;
  isFullMoon: boolean;
  isStorm: boolean;
}

export interface SoilTypeDef {
  id: SoilTypeKey;
  name: string;
  shortName: string;
  waterRetention: number; // 0..1 (higher keeps water longer)
  drainageRate: number; // 0..1 (higher drains excess faster)
  nutrientRetention: number; // 0..1 (higher loses NPK slower)
  baseOrganicMatter: number; // 0..100
  baseFertility: number; // 0..100
  basePH: number; // 3.5..9.5
  baseN: number;
  baseP: number;
  baseK: number;
  switchCostCoin: number;
  color: string;
  surfaceDry: string;
  surfaceMoist: string;
  surfaceWet: string;
  desc: string;
}

export interface PlotSoilState {
  plotId: string;
  soilType: SoilTypeKey;
  moisture: number; // 0..100
  pH: number; // 3.5..9.5
  nitrogen: number; // 0..100
  phosphorus: number; // 0..100
  potassium: number; // 0..100
  organicMatter: number; // 0..100
  fertility: number; // 0..100 (composite formula, NOT sum of NPK)
  drainageEfficiency: number; // 0..100
  waterlogHours: number; // sustained hours above 92%
  restHours: number; // hours resting empty
  lastPlantId?: string;
  consecutiveSameCrop: number;
  harvestCount: number;
  lastSimulationTime: number; // game hour
}

export interface PlantEnvironmentProfile {
  plantId: string;
  preferredSeason: SeasonKey;
  secondarySeasons: SeasonKey[];
  optimalTemperature: number; // °C
  temperatureTolerance: number; // ±°C
  preferredSoil: SoilTypeKey;
  optimalPH: number; // 3.5..9.5
  phTolerance: number; // ±pH
  waterRequirement: 'low' | 'medium' | 'high';
  optimalMoistureMin: number;
  optimalMoistureMax: number;
  nutrientRequirement: { n: number; p: number; k: number }; // target 0..100 levels
  droughtTolerance: number; // 0..1
  floodTolerance: number; // 0..1
  isDefaultProfile?: boolean;
}

export interface CompatibilityReport {
  score: number; // 0..100
  tier: CompatibilityTier;
  label: string;
  breakdown: {
    season: number;
    temperature: number;
    soil: number;
    pH: number;
    moisture: number;
    nutrient: number;
  };
  growthMultiplier: number; // clamped within config
  waterFactor: number;
  nutrientFactor: number;
  temperatureFactor: number;
  phFactor: number;
  yieldBonusPct: number;
  qualityScore: number; // 0..100
  bloomFactor: number;
  diseaseResistFactor: number;
  limitingFactors: string[];
  recommendations: string[];
  warnings: string[];
}

export interface EnvironmentSimulationLog {
  plotId: string;
  timestamp: number; // game hour
  previousState: { moisture: number; fertility: number; n: number; p: number; k: number; pH: number };
  updatedState: { moisture: number; fertility: number; n: number; p: number; k: number; pH: number };
  appliedModifiers: string[];
  triggeredEvents: string[];
}

export interface EcoSystemState {
  schemaVersion: number;
  migratedAt: number; // game hour
  migrationGraceUntil: number; // game hour
  plotSoils: Record<string, PlotSoilState>;
  waterConsumedTotal: number;
  waterConsumedToday: number;
  waterConsumedDay: number;
  logs: EnvironmentSimulationLog[];
  living?: LivingEcosystemState;
  world?: WorldState;
  research?: ResearchState;
  genetics?: GeneticsState;
}

// --- P2: LIVING ECOSYSTEM ENGINE ---

export type ThreatCategory = 'pest' | 'disease';

export type HabitatKey =
  | 'pollinator_garden'
  | 'soil_habitat'
  | 'pond_wetland'
  | 'wildlife_shelter';

export type CoverageGroup = 'zone_a' | 'zone_b' | 'all';

export type FloweringStage =
  | 'vegetative'
  | 'budding'
  | 'flowering'
  | 'pollination'
  | 'fruiting'
  | 'harvest_ready';

export type ActivityPeriod = 'day' | 'night' | 'both';

export type EcologicalEventType =
  | 'pollinator_bloom'
  | 'beneficial_visit'
  | 'pest_outbreak'
  | 'ecosystem_recovery'
  | 'seasonal_migration';

export type BiodiversityLevel = 'poor' | 'low' | 'moderate' | 'rich' | 'high';

export interface HelperEcologicalProfile {
  helperId: HelperKey;
  roleLabel: string;
  preferredHabitat: HabitatKey;
  activityPeriod: ActivityPeriod;
  environmentalRequirement: {
    minTempC: number;
    maxTempC: number;
    maxRainfall: number; // > this limits flying/surface activity
    minMoisture?: number;
    minOrganicMatter?: number;
  };
  interactionTargets: {
    plants?: 'flowering' | 'all';
    pests?: ThreatKey[];
    soil?: boolean;
    monitoring?: boolean;
  };
  interactionStrength: number; // 0..1 base strength per unit
  populationLimit: number;
  coverageGroup: CoverageGroup;
  ecologicalContribution: string;
}

export interface HabitatDef {
  id: HabitatKey;
  name: string;
  shortName: string;
  supportedSpecies: HelperKey[];
  baseCoverageGroup: CoverageGroup;
  maxLevel: number;
  buildCostCoin: number;
  upgradeBaseCoin: number;
  desc: string;
  ecologicalBenefit: string;
}

export interface HabitatState {
  habitatId: HabitatKey;
  habitatType: HabitatKey;
  level: number; // 0 = chưa xây, 1..5 = cấp độ
  condition: number; // 0..100
  attractionRating: number; // 0..100
  supportedSpecies: HelperKey[];
  coverageGroup: CoverageGroup;
}

export interface PollinationState {
  plotId: string;
  needsPollination: boolean;
  floweringStage: FloweringStage;
  pollinationIndex: number; // 0..100
  pollinationActivity: number; // 0..100
  fruitSetModifier: number; // 1.0..1.18
  yieldBonusPct: number; // 0..12
  lastPollinationTime: number;
}

export interface PlotEcologicalState {
  plotId: string;
  pollination: PollinationState;
  pestPressure: number; // 0..100
  diseasePressure: number; // 0..100
  ecologicalHealth: number; // 0..100
  lastUpdateTime: number;
}

export interface HelperInteraction {
  helperId: HelperKey;
  interactionType: 'pollination' | 'pest_control' | 'soil_improvement' | 'night_monitoring';
  targetType: 'plant' | 'pest' | 'soil' | 'garden';
  targetId: string;
  interactionStrength: number; // 0..1
  coverageGroup: CoverageGroup;
  activityFactor: number; // 0..1 current time/weather effectiveness
  statusReason: string;
  lastInteractionTime: number;
}

export interface EcologicalEvent {
  eventId: string;
  eventType: EcologicalEventType;
  name: string;
  desc: string;
  startTime: number;
  duration: number; // hours
  affectedPlots: string[];
  affectedSpecies: HelperKey[];
  eventStatus: 'active' | 'completed';
  rewardSummary?: string;
}

export interface EcologicalSimulationLog {
  timestamp: number;
  plotId: string;
  interactionType: string;
  sourceEntity: string;
  targetEntity: string;
  appliedEffect: string;
  previousState: { pollination: number; pest: number; disease: number };
  updatedState: { pollination: number; pest: number; disease: number };
}

export interface BiodiversityReport {
  score: number; // 0..100
  level: BiodiversityLevel;
  label: string;
  titleUnlocked: string;
  breakdown: {
    plantDiversity: number;
    helperDiversity: number;
    habitatDiversity: number;
    pollinationActivity: number;
    ecologicalBalance: number;
    soilEcosystemHealth: number;
  };
}

export interface LivingEcosystemConfig {
  biodiversityWeights: {
    plantDiversity: number;
    helperDiversity: number;
    habitatDiversity: number;
    pollinationActivity: number;
    ecologicalBalance: number;
    soilEcosystemHealth: number;
  };
  zoneAssignments: {
    zone_a: number[]; // plot indices
    zone_b: number[];
  };
  maxActiveEvents: number;
  maxPollinationBonusPct: number;
  maxPestReductionPerHour: number;
  maxDiseaseMitigationFactor: number; // <= 0.45 so helpers never replace cures
  eventCooldownHours: number;
}

export interface LivingEcosystemState {
  schemaVersion: number;
  gardenId: string; // P3 World Expansion ready
  biodiversityScore: number;
  ecosystemHealth: number;
  pollinationIndex: number;
  pestPressure: number;
  diseasePressure: number;
  lastSimulationTime: number;
  habitats: Record<HabitatKey, HabitatState>;
  plots: Record<string, PlotEcologicalState>;
  activeEvents: EcologicalEvent[];
  eventHistory: EcologicalEvent[];
  lastEventTriggeredAt: Record<string, number>;
  logs: EcologicalSimulationLog[];
}

// --- P3: WORLD EXPANSION ENGINE ---

export type RegionKey =
  | 'dong_bang_phu_sa'
  | 'rung_nhiet_doi'
  | 'cao_nguyen_suong_mu'
  | 'dam_lay_ho_nuoc'
  | 'thung_lung_kho_han';

export type RegionStatus = 'locked' | 'unlocked' | 'developing' | 'fully_restored';

export interface RegionClimateProfile {
  baseTempOffset: number; // relative to global baseTemperatureC
  diurnalSwingMult: number; // day/night temperature swing factor
  humidityOffset: number; // air humidity offset
  sunlightOffset: number;
  rainfallMult: number;
  windMult: number;
  fogChance: number; // 0..1 deterministic probability of mist (changes light/air humidity, NOT soil wet!)
  waterAvailability: 'abundant' | 'normal' | 'limited';
  seasonalModifiers: Record<SeasonKey, { tempOffset: number; rainfallMult: number; growthBias: number }>;
}

export interface RegionUnlockRequirement {
  collectedPlants?: number;
  totalHarvest?: number;
  biodiversityScore?: number;
  totalWaterActions?: number;
  coinCost: number;
}

export type RegionMissionObjective =
  | 'harvest_adapted'
  | 'build_habitat'
  | 'reach_biodiversity'
  | 'harvest_count'
  | 'switch_soil'
  | 'water_count';

export interface RegionMissionDef {
  missionId: string;
  regionId: RegionKey;
  title: string;
  desc: string;
  objective: RegionMissionObjective;
  target: number;
  reward: {
    coin?: number;
    tk?: number;
    essence?: number;
    universal?: number;
    masteryXp: number;
  };
}

export interface RegionMissionProgress {
  missionId: string;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface RegionalDiscoveryRecord {
  id: string;
  regionId: RegionKey;
  timestamp: number; // game hour
  kind: 'unlock' | 'adapted_plant' | 'habitat' | 'biodiversity' | 'season_cycle' | 'mission' | 'restored';
  title: string;
  detail: string;
}

export interface RegionDefinition {
  regionId: RegionKey;
  regionName: string;
  shortName: string;
  classification: string;
  description: string;
  themeColor: string;
  accentBg: string;
  mapPos: { x: number; y: number }; // 0..100 SVG coordinates
  defaultSoil: SoilTypeKey;
  soilDistribution: SoilTypeKey[];
  supportedHabitats: HabitatKey[];
  preferredHelpers: HelperKey[];
  nativePlantTags: string[]; // plant archetype IDs naturally adapted
  climateProfile: RegionClimateProfile;
  unlockRequirements: RegionUnlockRequirement;
  defaultPlots: number;
  maxPlots: number;
  plotExpandBaseCost: number;
  isHomeRegion?: boolean;
  waterloggedWarningNote?: string;
}

export interface RegionalGardenState {
  gardenId: string;
  regionId: RegionKey;
  plots: (PlotState | null)[];
  autoWaterActive: Record<string, boolean>;
  plotSoils: Record<string, PlotSoilState>;
  living: LivingEcosystemState;
  lastSimulationTime: number;
}

export interface RegionState {
  regionId: RegionKey;
  unlocked: boolean;
  regionalMasteryXp: number;
  regionalMasteryLevel: number; // 1..5
  adaptedHarvests: number;
  totalRegionalHarvests: number;
  habitatsBuiltCount: number;
  maxBiodiversityReached: number;
  lastVisitedAt: number;
  lastSimulationTime: number;
  missions: Record<string, RegionMissionProgress>;
  journal: RegionalDiscoveryRecord[];
  /** Stored garden snapshot when player is currently visiting a different region. */
  garden?: RegionalGardenState;
}

export interface WorldState {
  schemaVersion: number;
  activeRegionId: RegionKey;
  regions: Record<RegionKey, RegionState>;
}

// --- P4: BOTANICAL RESEARCH & ADVANCED PLANT SCIENCE ---

export type ResearchBranchKey =
  | 'anatomy'
  | 'cell'
  | 'physiology'
  | 'development'
  | 'ecology';

export type PlantResearchStatus =
  | 'undiscovered'
  | 'observed'
  | 'anatomy_studied'
  | 'physiology_studied'
  | 'ecology_studied'
  | 'fully_researched';

export type TaxonomicGroup =
  | 'flowering_dicot'
  | 'flowering_monocot'
  | 'aquatic'
  | 'succulent'
  | 'fern_spore'
  | 'fungus_like';

export type ScientificReviewStatus = 'verified' | 'simplified_model' | 'unverified';

export interface ScientificSourceMeta {
  sourceName: string;
  sourceRef: string;
  reviewStatus: ScientificReviewStatus;
  contentVersion: string;
  lastUpdated: string;
}

export interface PlantScientificProfile {
  plantId: string;
  commonName: string;
  scientificName: string | null;
  family: string | null;
  taxonomicGroup: TaxonomicGroup;
  taxonomicLabel: string;
  growthType: string;
  reproductionType: 'flowering_seed' | 'spore_bearing' | 'vegetative_bulb' | 'mycelial_spore';
  reproductionLabel: string;
  adaptationGroup: 'xerophyte' | 'hydrophyte' | 'mesophyte' | 'shade_tolerant';
  adaptationLabel: string;
  hasTrueFlowers: boolean;
  verificationStatus: ScientificReviewStatus;
  notes: string;
}

export interface PlantOrganDef {
  id: 'root' | 'stem' | 'leaf' | 'reproductive' | 'fruit' | 'seed';
  name: string;
  scientificName: string;
  layer: 'underground' | 'support' | 'canopy' | 'reproduction';
  summary: string;
  functions: string[];
  cutawayNote: string;
  nonFloweringNote: string;
  pos3d: { x: number; y: number; z: number; r: number };
  color: string;
}

export interface PlantTissueDef {
  id: string;
  group: 'meristematic' | 'dermal' | 'ground' | 'vascular';
  groupLabel: string;
  name: string;
  scientificName: string;
  location: string;
  structure: string;
  functions: string[];
  simulationNote: string;
  examplePlantIds: string[];
}

export interface CellOrganelleDef {
  id:
    | 'cell_wall'
    | 'cell_membrane'
    | 'cytoplasm'
    | 'nucleus'
    | 'chloroplast'
    | 'mitochondria'
    | 'vacuole'
    | 'er'
    | 'golgi'
    | 'ribosome';
  name: string;
  scientificName: string;
  functionSummary: string;
  structure: string;
  interactions: string[];
  viewHighlight: 'normal' | 'chloroplast' | 'membrane' | 'vacuole';
  pos3d: { x: number; y: number; z: number; r: number };
  color: string;
}

export interface MicroscopeSlideDef {
  id: 'leaf_epidermis' | 'stem_cross' | 'root_cross' | 'vascular_bundle' | 'chloroplast_detail' | 'cell_overview';
  name: string;
  specimenLabel: string;
  magnifications: number[];
  keyStructures: string[];
  observationNote: string;
  scaleBarUm: Record<number, string>;
}

export interface HormoneDef {
  id: 'auxin' | 'gibberellin' | 'cytokinin' | 'aba' | 'ethylene';
  name: string;
  synthesisSite: string;
  transport: string;
  functions: string[];
  phenomena: string;
  examples: string;
  color: string;
}

export interface KnowledgeArticleDef {
  articleId: string;
  branch: ResearchBranchKey;
  title: string;
  summary: string;
  keyPoints: string[];
  prerequisiteIds: string[];
  xpReward: number;
  sourceMeta: ScientificSourceMeta;
}

export type ExperimentTemplateId =
  | 'exp_light_photo'
  | 'exp_temp_growth'
  | 'exp_ph_uptake'
  | 'exp_water_transpiration'
  | 'exp_region_adaptation'
  | 'exp_pollination_fruit';

export interface ExperimentDataPoint {
  x: number;
  xLabel: string;
  y: number;
  ySecondary?: number;
  note?: string;
}

export interface ExperimentRunRecord {
  runId: string;
  templateId: ExperimentTemplateId;
  title: string;
  plantId: string;
  regionId: RegionKey;
  independentVar: string;
  dependentVar: string;
  controlledVars: Record<string, string | number>;
  inputParams: Record<string, number | string>;
  points: ExperimentDataPoint[];
  summary: string;
  limitingFactor?: string;
  conclusion: string;
  simulationVersion: string;
  randomSeed: number;
  isSimulation: true;
  createdAt: number; // game hour
}

export interface PlantResearchProgress {
  plantId: string;
  anatomyStudied: boolean;
  physiologyStudied: boolean;
  ecologyStudied: boolean;
  observedCount: number;
  lastStudiedAt: number;
}

export interface ResearchJournalEntry {
  id: string;
  kind: 'article' | 'experiment' | 'species' | 'milestone';
  title: string;
  detail: string;
  branch?: ResearchBranchKey;
  plantId?: string;
  timestamp: number;
}

export interface ResearchState {
  schemaVersion: number;
  researchXp: number;
  researchLevel: number;
  discoveredArticles: string[];
  branchXp: Record<ResearchBranchKey, number>;
  species: Record<string, PlantResearchProgress>;
  experimentHistory: ExperimentRunRecord[];
  journal: ResearchJournalEntry[];
  completedTemplates: string[];
  lastUpdatedAt: number;
}

// --- P5: GENETIC RESEARCH & ADVANCED BREEDING ENGINE ---

export type InheritanceMode =
  | 'dominant'
  | 'recessive'
  | 'incomplete_dominance'
  | 'polygenic'
  | 'environment_influenced';

export type BreedingCompatibilityStatus =
  | 'compatible'
  | 'conditional'
  | 'incompatible'
  | 'unknown';

export type SelectionObjectiveKey =
  | 'fast_growth'
  | 'high_yield'
  | 'drought_resistant'
  | 'disease_resistant'
  | 'high_photosynthesis'
  | 'environmental_adaptation'
  | 'balanced';

export interface TraitInheritanceMeta {
  index: number;
  code: string;
  name: string;
  geneType: 'trội' | 'lặn';
  inheritanceMode: InheritanceMode;
  modeLabel: string;
  note: string;
}

export interface MendelianCrossResult {
  traitLabel: string;
  parentA: 'AA' | 'Aa' | 'aa';
  parentB: 'AA' | 'Aa' | 'aa';
  grid: Array<{ cell: string; genotype: 'AA' | 'Aa' | 'aa'; phenotype: 'dominant' | 'recessive' }>;
  genotypeRatio: { AA: number; Aa: number; aa: number }; // percentages summing to 100
  phenotypeRatio: { dominant: number; recessive: number }; // percentages summing to 100
  disclaimer: string;
}

export interface GeneticProfileView {
  plantId: string;
  specimenId?: string;
  commonName: string;
  traits: TraitLevels;
  totalGeneLevel: number;
  dominantCodes: string[];
  recessiveCodes: string[];
  geneticStability: number; // 0..100
  generation: number; // 0 = gốc, 1 = F1, 2 = F2...
  parentASpecies: string | null;
  parentBSpecies: string | null;
  phenotypeSummary: string[];
  envModifierPct: number;
  regionId: RegionKey;
}

export interface TraitForecastItem {
  index: number;
  code: string;
  name: string;
  geneType: 'trội' | 'lặn';
  inheritanceMode: InheritanceMode;
  parentALevel: number;
  parentBLevel: number;
  predictedMin: number;
  predictedMax: number;
  expressionProbability: number; // 0..100
}

export interface InheritancePrediction {
  parentAId: string;
  parentBId: string;
  compatibility: BreedingCompatibilityStatus;
  compatibilityLabel: string;
  matchingRecipeId: string | null;
  matchingResultId: string | null;
  recipeDiscovered: boolean;
  geneticSimilarity: number; // 0..100
  traitForecasts: TraitForecastItem[];
  potentialPhenotype: string;
  resourceCost: { coin: number; water: number };
  simulationSeed: number;
  modelVersion: string;
  isPredictionOnly: true;
}

export interface SelectionTrialResult {
  regionId: RegionKey;
  regionName: string;
  growthRate: number; // 0..100
  harvestQuality: number; // 0..100
  waterConsumption: number; // 0..100 (lower = saves water)
  diseaseResistance: number; // 0..100
  envCompatibility: number; // 0..100
  survivalPerformance: number; // 0..100
}

export interface BreedingLineRecord {
  lineId: string;
  name: string;
  sourcePlantId: string;
  parentAId: string;
  parentBId: string | null;
  generation: number;
  objective: SelectionObjectiveKey;
  selectionScore: number; // 0..100
  geneticStability: number; // 0..100
  traitsSnapshot: TraitLevels;
  highlightedTraits: string[];
  regionId: RegionKey;
  trialResult: SelectionTrialResult;
  createdAt: number;
}

export interface SeedBankEntry {
  entryId: string;
  plantId: string;
  label: string;
  breedingLineId?: string;
  generation: number;
  regionId: RegionKey;
  traitsSnapshot: TraitLevels;
  highlightedTraits: string[];
  source: 'collection' | 'breeding' | 'selection';
  specimenRefId?: string; // reference only — never duplicates inventory items
  storedAt: number;
}

export interface GeneticSimulationRecord {
  simId: string;
  experimentType: string;
  parentAId: string;
  parentBId: string;
  seed: number;
  modelVersion: string;
  summary: string;
  createdAt: number;
}

export interface DiversityReport {
  score: number; // 0..100
  classification: 'Very Low' | 'Low' | 'Moderate' | 'High' | 'Very High';
  labelVi: string;
  traitDiversity: number;
  lineageDiversity: number;
  parentDiversity: number;
  populationVariation: number;
  geneticStability: number;
  note: string;
}

export interface PedigreeNode {
  id: string;
  speciesId: string;
  label: string;
  generation: number;
  isLegacyUnknown: boolean;
  traits: TraitLevels;
  parentA: PedigreeNode | null;
  parentB: PedigreeNode | null;
}

export interface GeneticsState {
  schemaVersion: number;
  breedingLines: BreedingLineRecord[];
  seedBank: SeedBankEntry[];
  simulations: GeneticSimulationRecord[];
  conservationClaimed: string[];
  lastUpdatedAt: number;
}



