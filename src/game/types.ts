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
  | 'help';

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
  code: string; // e.g. 'G+' / 'd-'
  effectPerLevel: string;
  summary: string;
  bonusPercent: number;
}

export interface PlotState {
  id: string;
  growth: number; // in days
  health: number; // 0..5
  moist: number; // 0..100
  fed: number; // S.t when last fed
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

export interface GameState {
  version: number;
  t: number; // game hours
  last: number; // real timestamp ms
  fast: boolean;
  water: number;
  coin: number;
  tk: number;
  essence: number;
  universal: number; // universal fertilizer bags ready to use
  boost: number; // +1 day growth serums
  m: Record<MaterialKey, number>;
  bags: CompostBag[];
  plots: Array<PlotState | null>;
  done: DailyState;
  day: number;
  streak: number;
  lastCheckinDay: number;
  got: Record<string, number>; // total harvested count by plant id
  lv: Record<string, [number, number, number, number]>; // 4 gene levels (0..5)
  dup: Record<string, number>; // spare card duplicates
  inv: Record<string, number>; // harvested crops waiting to sell
  pityRare: number; // pulls since tier >= 2
  pityEpic: number; // pulls since tier >= 3
  pityLeg: number; // pulls since tier >= 4
  totalPulls: number;
  pullHistory: PullResult[];
  orders: MarketOrder[];
  ordersDay: number;
  discoveredRecipes: string[]; // recipe ids discovered in GeneLab
  breedHistory: CrossbreedRecord[];
  puzzleStreak: number;
  sound: boolean;
  theme: 'light' | 'dark';
}
