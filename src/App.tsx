/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudRain,
  CloudSun,
  Dna,
  Flame,
  FlaskConical,
  Grid2x2,
  Microscope,
  HelpCircle,
  Home,
  Moon,
  Puzzle,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Store,
  Sun,
  Swords,
  Trophy,
  User,
  Wind,
  X,
} from 'lucide-react';
import { HomeView } from './components/HomeView';
import {
  BananaIcon,
  BoneIcon,
  CoinIcon,
  DropIcon,
  EssenceIcon,
  GrassIcon,
  TicketIcon,
} from './components/Icons';

// Lazy-loaded routes & modal to keep initial bundle small and low-RAM
const AccountModal = lazy(() => import('./components/AccountModal').then((m) => ({ default: m.AccountModal })));
const BookView = lazy(() => import('./components/BookView').then((m) => ({ default: m.BookView })));
const CareGuideView = lazy(() => import('./components/CareGuideView').then((m) => ({ default: m.CareGuideView })));
const GachaView = lazy(() => import('./components/GachaView').then((m) => ({ default: m.GachaView })));
const GardenView = lazy(() => import('./components/GardenView').then((m) => ({ default: m.GardenView })));
const PlantCareView = lazy(() => import('./components/GardenView').then((m) => ({ default: m.PlantCareView })));
const SeedPickerView = lazy(() => import('./components/GardenView').then((m) => ({ default: m.SeedPickerView })));
const GeneLabView = lazy(() => import('./components/GeneLabView').then((m) => ({ default: m.GeneLabView })));
const SeedMarketView = lazy(() => import('./components/SeedMarketView').then((m) => ({ default: m.SeedMarketView })));
const ExhibitionView = lazy(() => import('./components/ExhibitionView').then((m) => ({ default: m.ExhibitionView })));
const SanctuaryView = lazy(() => import('./components/SanctuaryView').then((m) => ({ default: m.SanctuaryView })));
const HelpView = lazy(() => import('./components/HelpView').then((m) => ({ default: m.HelpView })));
const MarketView = lazy(() => import('./components/MarketView').then((m) => ({ default: m.MarketView })));
const MixView = lazy(() => import('./components/MixView').then((m) => ({ default: m.MixView })));
const PuzzlesView = lazy(() => import('./components/PuzzlesView').then((m) => ({ default: m.PuzzlesView })));
const ShopView = lazy(() => import('./components/ShopView').then((m) => ({ default: m.ShopView })));
const TasksView = lazy(() => import('./components/TasksView').then((m) => ({ default: m.TasksView })));
const BattlePrepView = lazy(() => import('./components/BattlePrepView').then((m) => ({ default: m.BattlePrepView })));
const ResearchCenterView = lazy(() => import('./components/ResearchCenterView').then((m) => ({ default: m.ResearchCenterView })));
import { auth, googleProvider, testFirestoreConnection } from './firebase';
import { getAchievementReward, getAchievementTarget } from './game/achievements';
import { playSound } from './game/audio';
import { loadCloudSave, saveCloudSave, syncUserProfile } from './game/cloudSync';
import { buildCompactSave } from './game/compactSave';
import { decideSync, isPristine, markLocalChange, readMeta, switchOwner, writeMeta } from './game/syncPolicy';
import { SyncConflictModal } from './components/SyncConflictModal';
import {
  getBatchLevelUpCost,
  getPlantLevel,
  getPlantSkillLevels,
  getSkillUpgradeCost,
  MAX_BATTLE_DECK,
  MAX_PLANT_LEVEL,
  MAX_SKILL_LEVEL,
  SKILL_KINDS,
} from './game/battle';
import {
  CHECKIN_REWARDS,
  COLLECTOR_NAMES,
  FERTILIZERS,
  HELPERS,
  MATERIAL_KEYS,
  MAX_LEGACY_SLOTS,
  MAX_PLOTS,
  MUTATIONS,
  PLANTS,
  PLOT_UNLOCK_COSTS,
  RESOURCE_NAMES,
  SKILL_MATS,
  SPECIAL_MATS,
  THREATS,
  TIERS,
  TRAITS,
  WEATHER_INFO,
} from './game/data';
import {
  addResource,
  advanceTickWithReport,
  craftCardFromShards,
  createInitialState,
  evaluateExhibitionScore,
  generateExhibitionRivals,
  getBonusTicketChance,
  getDailyExhibitionTheme,
  getDailyHotCrops,
  getExtraYieldChance,
  getFertilizerBonusMult,
  getGoldenHarvestChance,
  getMoistureEfficiency,
  getPollinatorBonus,
  getSellPrice,
  getSkyMode,
  getSpecialMatDropChance,
  getSpecimenPrice,
  getTraitLevels,
  getUpgradeCost,
  getWeatherAt,
  getWeatherCompatibility,
  hasEnoughCost,
  hydrateState,
  loadState,
  localGameHour,
  openMysteryBox,
  performBreakthrough,
  performCrossbreed,
  performEvolution,
  performGachaRolls,
  saveState,
} from './game/engine';
import type {
  AchievementDef,
  AfkState,
  AfkSummary,
  AuthIdentity,
  CareBookDef,
  FertilizerKey,
  GameState,
  GeneExtract,
  HabitatKey,
  HelperKey,
  LegacyPlantEntry,
  MaterialKey,
  MutationItemKey,
  MutationKey,
  PlantSpecimen,
  PullResult,
  ResourceKey,
  RestorationZoneDef,
  SeedListing,
  ShopItem,
  SkillLevels,
  SkillMaterialKey,
  SoilTypeKey,
  SpecialMaterialKey,
  TraitLevels,
  ViewKey,
  WeeklyQuestDef,
} from './game/types';
import {
  SOIL_TYPES,
  SPECIAL_FERTILIZER_SOIL_EFFECTS,
  applyCropRotationBonus,
  applyFertilizerToSoil,
  applyHarvestSoilEffect,
  createPlotSoilState,
  ensureEcosystemState,
  evaluatePlotCompatibility,
  getCompostSoilDelta,
  getPlotSoil,
  recordWaterConsumption,
  switchPlotSoilType,
} from './game/ecosystem';
import {
  HABITAT_DEFS,
  buildOrUpgradeHabitat,
  ensureLivingEcosystemState,
  getHabitatUpgradeCost,
} from './game/livingEcosystem';
import {
  REGION_DEFS,
  REGION_MISSIONS,
  ensureWorldState,
  getMasteryLevelFromXp,
  getPlantRegionalSuitability,
  getRegionExpandPlotCost,
  recordRegionalProgress,
  switchActiveRegion,
  unlockRegion,
} from './game/world';
import {
  ensureResearchState,
  recordArticleDiscovered,
  recordExperimentRun,
  recordSpeciesResearch,
} from './game/research';
import {
  CONSERVATION_MISSIONS,
  addSeedBankEntry,
  calculateGeneticDiversityIndex,
  ensureGeneticsState,
  recordGeneticSimulation,
  removeSeedBankEntry,
  saveBreedingLine,
} from './game/genetics';
import type {
  BreedingLineRecord,
  ExperimentRunRecord,
  GeneticSimulationRecord,
  RegionKey,
  SeedBankEntry,
} from './game/types';

const LOCAL_ACCOUNTS_KEY = 'vuon_mam_local_accounts_v1';
const MAX_STORED_ACCOUNTS = 10;

function normalizeLocalUsername(raw: string): string {
  return raw.trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
}

function readLocalAccountVault(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.startsWith('vmu_')) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function saveLocalAccountToken(username: string, accountToken: string): void {
  if (!accountToken.startsWith('vmu_')) return;
  try {
    const key = normalizeLocalUsername(username);
    const vault = readLocalAccountVault();
    delete vault[key];
    vault[key] = accountToken;
    const keys = Object.keys(vault);
    while (keys.length > MAX_STORED_ACCOUNTS) {
      const oldest = keys.shift();
      if (oldest) delete vault[oldest];
    }
    window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(vault));
  } catch {
    // Ignore storage quota errors
  }
}

type SyncMode = 'auto' | 'forceUpload' | 'forceDownload';

interface RemoteSave {
  uid: string;
  load(): Promise<{ saveData: Partial<GameState>; updatedAt: string } | null>;
  save(state: GameState): Promise<string>;
}

const firestoreRemote = (uid: string): RemoteSave => ({
  uid,
  load: () => loadCloudSave(uid),
  save: (state) => saveCloudSave(uid, state),
});

function supabaseRemote(uid: string, token: string): RemoteSave {
  const call = async (init: RequestInit) => {
    const resp = await fetch('/api/garden/save', {
      credentials: 'same-origin',
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error('sync_failed');
    return resp.json();
  };
  return {
    uid,
    load: async () => (await call({ method: 'GET' })).save ?? null,
    save: async (state) => {
      const payload = JSON.stringify(state).length > 170_000 ? buildCompactSave(state) : state;
      return (
        await call({
          method: 'POST',
          body: JSON.stringify({ saveData: payload, ownedCount: Object.keys(state.lv).length, coin: state.coin }),
        })
      ).updatedAt;
    },
  };
}

export default function App() {
  const initialBootRef = useRef<{ state: GameState; afkSummary?: AfkSummary } | null>(null);
  if (!initialBootRef.current) {
    initialBootRef.current = advanceTickWithReport(loadState());
  }

  const [state, setState] = useState<GameState>(initialBootRef.current.state);
  const [afkReport, setAfkReport] = useState<AfkSummary | undefined>(
    initialBootRef.current.afkSummary
  );
  const [view, setView] = useState<ViewKey>('home');
  const [selectedPlot, setSelectedPlot] = useState(0);
  const [toast, setToast] = useState<string>('');
  const [lastGachaResults, setLastGachaResults] = useState<PullResult[]>([]);
  const [lastBoxResult, setLastBoxResult] = useState<PullResult | null>(null);
  const [lastBreed, setLastBreed] = useState<{
    resultId: string;
    isNew: boolean;
    isRecipe: boolean;
    bonusTraitUp?: number;
    mutation?: MutationKey;
    specimen?: PlantSpecimen;
  } | null>(null);

  // Account & Cloud Sync state (Firebase Google + Local Username/PIN backed by Supabase or browser)
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [localIdentity, setLocalIdentity] = useState<AuthIdentity | null>(null);
  const [localCloudEnabled, setLocalCloudEnabled] = useState(false);
  const [localStorageIssue, setLocalStorageIssue] = useState<'ok' | 'missing_url' | 'missing_key' | 'invalid_url' | ''>('');
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Chưa đồng bộ');
  const [dirtyRev, setDirtyRev] = useState(0);

  const activeIdentity: AuthIdentity | null = localIdentity
    ? localIdentity
    : user
      ? {
          provider: 'google',
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'Người làm vườn',
          email: user.email || '',
          getAuthToken: () => user.getIdToken(),
        }
      : null;

  const toastTimer = useRef<number | null>(null);
  const cloudLoadedUid = useRef<string | null>(null);
  const latestStateRef = useRef<GameState>(state);
  latestStateRef.current = state;

  const [conflict, setConflict] = useState<{
    remote: RemoteSave;
    cloud: GameState;
    updatedAt: string;
  } | null>(null);
  const conflictRef = useRef(false);
  const syncQueue = useRef<Promise<unknown>>(Promise.resolve());

  const markDirty = useCallback(() => {
    markLocalChange(window.localStorage);
    setDirtyRev((r) => r + 1);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 4400);
  }, []);

  // Clear toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // One-time Firestore connection health check
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  const replaceState = useCallback((next: GameState) => {
    latestStateRef.current = next;
    setState(next);
    saveState(next);
  }, []);

  // Mọi lần đồng bộ chạy lần lượt, và chỉ ghi đè khi biết chắc không làm mất thao tác nào
  const syncWith = useCallback(
    (remote: RemoteSave, mode: SyncMode): Promise<boolean> => {
      const run = async (): Promise<boolean> => {
        if (mode === 'auto' && conflictRef.current) return false;
        const store = window.localStorage;
        const owner = switchOwner(store, remote.uid, latestStateRef.current, createInitialState);
        if (owner.switched) replaceState(advanceTickWithReport(owner.state).state);

        const before = readMeta(store);
        const cloud = mode === 'forceUpload' ? null : await remote.load();
        let action =
          mode === 'forceUpload'
            ? 'upload'
            : mode === 'forceDownload'
              ? cloud ? 'download' : 'noop'
              : decideSync({
                  meta: readMeta(store),
                  cloudUpdatedAt: cloud?.updatedAt ?? null,
                  pristine: isPristine(latestStateRef.current, before),
                });
        // Người chơi vừa thao tác trong lúc đang tải: không tự ghi đè
        if (mode === 'auto' && action === 'download' && readMeta(store).rev !== before.rev) action = 'conflict';

        if (action === 'upload') {
          const { rev } = readMeta(store);
          const updatedAt = await remote.save(latestStateRef.current);
          writeMeta(store, { base: updatedAt, dirty: readMeta(store).rev !== rev });
        } else if (action === 'download' && cloud) {
          const { state: synced, afkSummary } = advanceTickWithReport(hydrateState(cloud.saveData));
          replaceState(synced);
          if (afkSummary) setAfkReport(afkSummary);
          writeMeta(store, { base: cloud.updatedAt, dirty: false });
        } else if (action === 'conflict' && cloud) {
          conflictRef.current = true;
          setConflict({ remote, cloud: hydrateState(cloud.saveData), updatedAt: cloud.updatedAt });
          setSyncStatus('Cần chọn bản lưu muốn giữ');
          return false;
        } else if (mode === 'forceDownload') {
          setSyncStatus('Chưa có bản lưu trên đám mây');
          return false;
        }
        setSyncStatus(
          `Đã đồng bộ lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
        );
        return true;
      };
      const next = syncQueue.current.then(run).catch(() => {
        setSyncStatus('Lỗi đồng bộ (đã lưu trên máy)');
        return false;
      });
      syncQueue.current = next;
      return next;
    },
    [replaceState]
  );

  const syncLocalFromCloud = useCallback(
    (uid: string, token: string, mode: SyncMode) => syncWith(supabaseRemote(uid, token), mode),
    [syncWith]
  );

  const resolveConflict = (useCloud: boolean) => {
    if (!conflict) return;
    const { remote, cloud, updatedAt } = conflict;
    const loser = useCloud ? latestStateRef.current : cloud;
    try {
      window.localStorage.setItem('vuonmam4-conflict-backup', JSON.stringify(loser));
    } catch {
      // Không đủ chỗ sao lưu tạm
    }
    conflictRef.current = false;
    setConflict(null);
    if (useCloud) {
      replaceState(advanceTickWithReport(cloud).state);
      writeMeta(window.localStorage, { base: updatedAt, dirty: false });
      setSyncStatus('Đang dùng bản trên đám mây');
    } else {
      void syncWith(remote, 'forceUpload');
    }
  };

  // Restore local Username+PIN session from HttpOnly cookie across page reloads
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/local', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'fetch' },
    })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then(
        (
          data: {
            sessionToken?: string;
            storageMode?: 'supabase' | 'browser';
            storageStatus?: 'ok' | 'missing_url' | 'missing_key' | 'invalid_url';
            user?: { uid: string; displayName: string; email: string } | null;
          } | null
        ) => {
          if (cancelled || !data) return;
          const isCloud = data.storageMode === 'supabase';
          // Có Supabase thì không cần giữ token tài khoản trên máy
          if (isCloud) window.localStorage.removeItem(LOCAL_ACCOUNTS_KEY);
          setLocalCloudEnabled(isCloud);
          setLocalStorageIssue(data.storageStatus || '');
          if (!data.user || !data.sessionToken) return;
          const token = data.sessionToken;
          setLocalIdentity({
            provider: 'local',
            uid: data.user.uid,
            displayName: data.user.displayName,
            email: data.user.email,
            getAuthToken: async () => token,
          });
          if (isCloud) {
            setSyncStatus('Đang đồng bộ từ Supabase...');
            void syncLocalFromCloud(data.user.uid, token, 'auto');
          } else {
            setSyncStatus('Đã lưu bền trên trình duyệt (dùng VM1/JSON để chuyển máy)');
          }
        }
      )
      .catch(() => {
        // Offline or server unavailable; keep guest mode seamlessly
      });
    return () => {
      cancelled = true;
    };
  }, [syncLocalFromCloud]);

  // Debounced local persistence (avoids synchronous JSON.stringify on every rapid click/tick)
  useEffect(() => {
    const t = window.setTimeout(() => saveState(state), 600);
    return () => window.clearTimeout(t);
  }, [state]);

  // Flush latest state immediately when closing or hiding tab
  useEffect(() => {
    const flush = () => saveState(latestStateRef.current);
    const onVis = () => {
      if (document.hidden) flush();
    };
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Show AFK summary toast when returning
  useEffect(() => {
    const rep = initialBootRef.current?.afkSummary;
    if (rep && (rep.autoWatered > 0 || rep.autoHarvested > 0)) {
      notify(
        `Chào mừng trở lại! Treo máy ${rep.hoursElapsed.toFixed(1)}h: tự tưới ${rep.autoWatered} lần, thu hoạch ${rep.autoHarvested} luống đất (+${rep.ticketsEarned} vé).`
      );
    }
  }, [notify]);

  const formatAuthError = useCallback((err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    if (code === 'auth/unauthorized-domain') {
      return `Tên miền "${host}" chưa được cấp phép trong Firebase Auth (Authentication → Settings → Authorized domains).`;
    }
    if (code === 'auth/popup-blocked') {
      return 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép pop-up và thử lại.';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Lỗi mạng khi kết nối Google Sign-In. Vui lòng kiểm tra kết nối và thử lại.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Phương thức đăng nhập Google chưa được bật trong Firebase Console.';
    }
    if (code === 'auth/invalid-api-key') {
      return 'Khóa cấu hình Firebase API không hợp lệ.';
    }
    return code ? `Đăng nhập Google gặp lỗi (${code}).` : 'Đăng nhập Google đã bị hủy hoặc gặp lỗi.';
  }, []);

  // Capture redirect sign-in result if popup fallback was triggered on standalone domains
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const msg = formatAuthError(err);
      setAuthError(msg);
      notify(msg);
    });
  }, [formatAuthError, notify]);

  // Auth listener & initial cloud hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setAuthError('');
      }
      if (!nextUser) {
        cloudLoadedUid.current = null;
        setSyncStatus('Chưa đăng nhập');
        return;
      }
      if (cloudLoadedUid.current === nextUser.uid) return;
      cloudLoadedUid.current = nextUser.uid;
      setSyncStatus('Đang kết nối dữ liệu...');
      try {
        await syncUserProfile(nextUser);
        await syncWith(firestoreRemote(nextUser.uid), 'auto');
      } catch {
        setSyncStatus('Không thể đồng bộ lúc này');
        notify('Không thể đồng bộ đám mây. Dữ liệu vẫn được lưu an toàn trên máy.');
      }
    });
    return () => unsub();
  }, [notify, syncWith]);

  // Debounced cloud auto-save strictly on user actions (not idle ticks)
  useEffect(() => {
    if (dirtyRev === 0) return;
    if (localIdentity && localCloudEnabled) {
      const timer = window.setTimeout(async () => {
        const token = await localIdentity.getAuthToken();
        await syncLocalFromCloud(localIdentity.uid, token, 'auto');
      }, 3000);
      return () => window.clearTimeout(timer);
    }
    if (!authReady || !user) return;
    const timer = window.setTimeout(() => void syncWith(firestoreRemote(user.uid), 'auto'), 3000);
    return () => window.clearTimeout(timer);
  }, [authReady, user, localIdentity, localCloudEnabled, dirtyRev, syncLocalFromCloud, syncWith]);

  // Real-time and fast simulation tick (paused while tab is hidden; catches up on return)
  useEffect(() => {
    const runTick = () => {
      setState((prev) => {
        const { state: next, afkSummary } = advanceTickWithReport(prev);
        if (afkSummary && (afkSummary.autoWatered > 0 || afkSummary.autoHarvested > 0)) {
          setAfkReport((old) => ({
            hoursElapsed: (old?.hoursElapsed || 0) + afkSummary.hoursElapsed,
            autoWatered: (old?.autoWatered || 0) + afkSummary.autoWatered,
            autoHarvested: (old?.autoHarvested || 0) + afkSummary.autoHarvested,
            ticketsEarned: (old?.ticketsEarned || 0) + afkSummary.ticketsEarned,
          }));
        }
        return next;
      });
    };

    const intervalMs = state.fast ? 2000 : 25000;
    const id = window.setInterval(() => {
      if (!document.hidden) runTick();
    }, intervalMs);

    const onVisible = () => {
      if (!document.hidden) runTick();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [state.fast]);

  const navigate = useCallback((next: ViewKey) => {
    setView(next);
    setMoreMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const sfx = useCallback(
    (fx: Parameters<typeof playSound>[0]) => {
      playSound(fx, state.sound);
    },
    [state.sound]
  );

  // --- Account Actions ---
  const handleLocalAuth = async (mode: 'register' | 'login', username: string, pin: string) => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const vault = readLocalAccountVault();
      const accountToken = vault[normalizeLocalUsername(username)];
      const resp = await fetch('/api/auth/local', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          mode,
          username,
          pin,
          ...(accountToken ? { accountToken } : {}),
        }),
      });
      const rawText = await resp.text();
      let data: {
        sessionToken?: string;
        accountToken?: string;
        storageMode?: 'supabase' | 'browser';
        storageStatus?: 'ok' | 'missing_url' | 'missing_key' | 'invalid_url';
        user?: { uid: string; displayName: string; email: string };
        message?: string;
      } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        const msg = `Máy chủ /api/auth/local phản hồi không hợp lệ (HTTP ${resp.status}). Hãy đảm bảo bản mới đã được deploy lên Vercel.`;
        setAuthError(msg);
        notify(msg);
        return;
      }
      if (!resp.ok || !data.sessionToken || !data.user) {
        const msg = data.message || `Không thể đăng nhập tài khoản nội bộ (HTTP ${resp.status}).`;
        setAuthError(msg);
        notify(msg);
        return;
      }
      if (data.storageMode === 'supabase') window.localStorage.removeItem(LOCAL_ACCOUNTS_KEY);
      if (data.accountToken) {
        saveLocalAccountToken(data.user.displayName, data.accountToken);
      }
      const isCloud = data.storageMode === 'supabase';
      setLocalCloudEnabled(isCloud);
      setLocalStorageIssue(data.storageStatus || '');
      const token = data.sessionToken;
      setLocalIdentity({
        provider: 'local',
        uid: data.user.uid,
        displayName: data.user.displayName,
        email: data.user.email,
        getAuthToken: async () => token,
      });
      if (isCloud) {
        setSyncStatus('Đang đồng bộ từ Supabase...');
        await syncLocalFromCloud(data.user.uid, token, 'auto');
        sfx('match');
        notify(`Xin chào ${data.user.displayName}! Đã đăng nhập tài khoản đám mây.`);
      } else {
        setSyncStatus('Đã lưu bền trên trình duyệt (dùng VM1/JSON để chuyển máy)');
        sfx('match');
        notify(`Xin chào ${data.user.displayName}! Tài khoản đã được lưu bền & mở khóa MCP.`);
      }
    } catch {
      const msg = 'Không kết nối được máy chủ xác thực nội bộ.';
      setAuthError(msg);
      notify(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleImportState = (nextState: GameState) => {
    const { state: synced, afkSummary } = advanceTickWithReport(nextState);
    setState(synced);
    if (afkSummary) setAfkReport(afkSummary);
    markDirty();
    sfx('harvest');
    notify('Đã khôi phục toàn bộ dữ liệu khu vườn từ bản sao lưu!');
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setLocalIdentity(null);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const isTopLevel =
        typeof window !== 'undefined' &&
        (() => {
          try {
            return window.self === window.top;
          } catch {
            return false;
          }
        })();
      if (code === 'auth/popup-blocked' && isTopLevel) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const msg = formatAuthError(redirectErr);
          setAuthError(msg);
          notify(msg);
          return;
        }
      }
      const msg = formatAuthError(err);
      setAuthError(msg);
      notify(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      if (localIdentity) {
        setLocalIdentity(null);
        await fetch('/api/auth/local', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'fetch',
          },
          body: JSON.stringify({ mode: 'logout' }),
        }).catch(() => {});
      }
      if (user) {
        await signOut(auth);
      }
      cloudLoadedUid.current = null;
      setSyncStatus('Chưa đăng nhập');
      setAuthError('');
      setAccountOpen(false);
      notify('Đã đăng xuất tài khoản. Dữ liệu vẫn được giữ an toàn trên máy.');
    } catch {
      notify('Không thể đăng xuất lúc này.');
    } finally {
      setAuthBusy(false);
    }
  };

  const runManualSync = async (mode: 'forceUpload' | 'forceDownload') => {
    const local = localIdentity && localCloudEnabled;
    if (!local && !user) return;
    setAuthBusy(true);
    const ok = local
      ? await syncLocalFromCloud(localIdentity.uid, await localIdentity.getAuthToken(), mode)
      : await syncWith(firestoreRemote(user!.uid), mode);
    conflictRef.current = false;
    setConflict(null);
    const up = mode === 'forceUpload';
    notify(
      ok
        ? up ? 'Đã sao lưu khu vườn lên đám mây.' : 'Đã tải bản lưu khu vườn mới nhất từ đám mây.'
        : up ? 'Không thể sao lưu lên đám mây lúc này.' : 'Không tải được bản lưu từ đám mây.'
    );
    setAuthBusy(false);
  };
  const handleUploadCloud = () => runManualSync('forceUpload');
  const handleDownloadCloud = () => runManualSync('forceDownload');

  // --- Daily, Weekly & Achievement Actions ---
  const handleClaimCheckin = () => {
    setState((prev) => {
      if (prev.lastCheckinDay === prev.day) return prev;
      const streak = prev.lastCheckinDay === prev.day - 1 ? prev.streak + 1 : 1;
      const totalBefore = prev.stats?.totalCheckins || 0;
      const cycleIdx = totalBefore % CHECKIN_REWARDS.length;
      const entry = CHECKIN_REWARDS[cycleIdx];
      let next: GameState = {
        ...prev,
        streak,
        lastCheckinDay: prev.day,
        done: { ...prev.done, checkin: true },
        stats: {
          ...prev.stats,
          totalCheckins: totalBefore + 1,
          totalCoinEarned: prev.stats.totalCoinEarned + (entry.rewards.coin || 0),
          maxStreak: Math.max(prev.stats.maxStreak, streak),
        },
      };
      const parts: string[] = [];
      for (const [rk, qty] of Object.entries(entry.rewards) as Array<[ResourceKey, number]>) {
        if (qty > 0) {
          next = addResource(next, rk, qty);
          parts.push(`${qty} ${RESOURCE_NAMES[rk]}`);
        }
      }
      sfx(entry.milestone ? 'pullMythic' : 'coin');
      notify(
        `Điểm danh ngày ${entry.day}/30${entry.label ? ` (${entry.label})` : ''}: nhận ${parts.join(', ')}.`
      );
      markDirty();
      return next;
    });
  };

  const handleAnswerQuiz = (correct: boolean) => {
    setState((prev) => {
      if (prev.done.quiz) return prev;
      markDirty();
      if (correct) {
        sfx('match');
        notify('Chính xác! Nhận 4 giọt nước và 15 xu.');
        return {
          ...prev,
          water: prev.water + 4,
          coin: prev.coin + 15,
          done: { ...prev.done, quiz: true },
          stats: {
            ...prev.stats,
            totalQuizRight: prev.stats.totalQuizRight + 1,
            totalCoinEarned: prev.stats.totalCoinEarned + 15,
          },
        };
      }
      sfx('wrong');
      notify('Chưa đúng rồi, mai thử lại câu mới nhé.');
      return { ...prev, done: { ...prev.done, quiz: true } };
    });
  };

  const handleCompleteBugs = () => {
    setState((prev) => {
      if (prev.done.bug) return prev;
      sfx('match');
      notify('Đã bắt sạch sâu lá! Nhận 2 bột xương, 2 vỏ chuối và 10 xu.');
      markDirty();
      return {
        ...prev,
        coin: prev.coin + 10,
        m: { ...prev.m, xuong: prev.m.xuong + 2, chuoi: prev.m.chuoi + 2 },
        done: { ...prev.done, bug: true },
        stats: {
          ...prev.stats,
          totalBugTasks: prev.stats.totalBugTasks + 1,
          totalCoinEarned: prev.stats.totalCoinEarned + 10,
        },
      };
    });
  };

  const handleCompleteWeeds = () => {
    setState((prev) => {
      if (prev.done.weed) return prev;
      sfx('match');
      notify('Đã nhổ sạch cỏ dại! Nhận 4 cỏ vụn và 10 xu.');
      markDirty();
      return {
        ...prev,
        coin: prev.coin + 10,
        m: { ...prev.m, co: prev.m.co + 4 },
        done: { ...prev.done, weed: true },
        stats: {
          ...prev.stats,
          totalWeedTasks: prev.stats.totalWeedTasks + 1,
          totalCoinEarned: prev.stats.totalCoinEarned + 10,
        },
      };
    });
  };

  const handleDrawWell = () => {
    setState((prev) => {
      if (prev.done.well) return prev;
      sfx('water');
      notify('Múc đầy thùng nước giếng! Nhận 6 giọt nước.');
      markDirty();
      return {
        ...prev,
        water: prev.water + 6,
        done: { ...prev.done, well: true },
        stats: {
          ...prev.stats,
          totalWellTasks: prev.stats.totalWellTasks + 1,
        },
      };
    });
  };

  const handleClaimMilestone = (key: 'harvest' | 'roll' | 'sell' | 'mix' | 'craft' | 'fert') => {
    setState((prev) => {
      const d = prev.done;
      if (key === 'harvest' && (d.harvestCount || 0) >= 1 && !d.claimedHarvest) {
        sfx('coin');
        notify('Nhận thưởng thu hoạch: 3 nước, 25 xu và 1 cỏ vụn.');
        markDirty();
        return {
          ...prev,
          water: prev.water + 3,
          coin: prev.coin + 25,
          m: { ...prev.m, co: prev.m.co + 1 },
          done: { ...d, claimedHarvest: true },
          stats: { ...prev.stats, totalCoinEarned: prev.stats.totalCoinEarned + 25 },
        };
      }
      if (key === 'roll' && (d.rollCount || 0) >= 1 && !d.claimedRoll) {
        sfx('coin');
        notify('Nhận thưởng quay thẻ: 20 xu và 8 tinh chất.');
        markDirty();
        return {
          ...prev,
          coin: prev.coin + 20,
          essence: prev.essence + 8,
          done: { ...d, claimedRoll: true },
          stats: {
            ...prev.stats,
            totalCoinEarned: prev.stats.totalCoinEarned + 20,
            totalEssenceEarned: prev.stats.totalEssenceEarned + 8,
          },
        };
      }
      if (key === 'sell' && (d.sellCount || 0) >= 1 && !d.claimedSell) {
        sfx('coin');
        notify('Nhận thưởng bán hàng: 1 vé quay và 15 xu.');
        markDirty();
        return {
          ...prev,
          tk: prev.tk + 1,
          coin: prev.coin + 15,
          done: { ...d, claimedSell: true },
          stats: { ...prev.stats, totalCoinEarned: prev.stats.totalCoinEarned + 15 },
        };
      }
      if (key === 'mix' && (d.mixCount || 0) >= 1 && !d.claimedMix) {
        sfx('coin');
        notify('Nhận thưởng ủ phân: 2 bột xương, 2 vỏ chuối và 3 nước.');
        markDirty();
        return {
          ...prev,
          water: prev.water + 3,
          m: { ...prev.m, xuong: prev.m.xuong + 2, chuoi: prev.m.chuoi + 2 },
          done: { ...d, claimedMix: true },
        };
      }
      if (key === 'craft' && (d.shardCraftCount || 0) >= 1 && !d.claimedCraft) {
        sfx('coin');
        notify('Nhận thưởng ghép thẻ: 1 Phụ gia Khoáng và 20 xu.');
        markDirty();
        const next = addResource(prev, 'mineral_dust', 1);
        return {
          ...next,
          coin: next.coin + 20,
          done: { ...next.done, claimedCraft: true },
          stats: { ...next.stats, totalCoinEarned: next.stats.totalCoinEarned + 20 },
        };
      }
      if (key === 'fert' && (d.fertUseCount || 0) >= 1 && !d.claimedCompat) {
        sfx('coin');
        notify('Nhận thưởng phân chuyên dụng: 1 Nhựa Sao và 18 xu.');
        markDirty();
        const next = addResource(prev, 'star_sap', 1);
        return {
          ...next,
          coin: next.coin + 18,
          done: { ...next.done, claimedCompat: true },
          stats: { ...next.stats, totalCoinEarned: next.stats.totalCoinEarned + 18 },
        };
      }
      return prev;
    });
  };

  const handleClaimWeekly = (quest: WeeklyQuestDef) => {
    setState((prev) => {
      if (prev.weekly.claimed?.[quest.id]) return prev;
      const val = Number(prev.weekly[quest.id]) || 0;
      if (val < quest.target) return prev;
      let next: GameState = {
        ...prev,
        weekly: {
          ...prev.weekly,
          claimed: { ...(prev.weekly.claimed || {}), [quest.id]: true },
        },
      };
      Object.entries(quest.reward).forEach(([k, amount]) => {
        next = addResource(next, k as ResourceKey, amount || 0);
      });
      sfx('harvest');
      notify(`Hoàn thành nhiệm vụ tuần: ${quest.title}!`);
      markDirty();
      return next;
    });
  };

  const handleClaimAchievement = (ach: AchievementDef, tierDone: number) => {
    setState((prev) => {
      const currentDone = prev.achClaimed[ach.id] || 0;
      if (currentDone !== tierDone) return prev;
      const target = getAchievementTarget(ach, tierDone);
      if (ach.metric(prev) < target) return prev;
      const rewards = getAchievementReward(ach, tierDone);
      let next: GameState = {
        ...prev,
        achClaimed: { ...prev.achClaimed, [ach.id]: tierDone + 1 },
      };
      Object.entries(rewards).forEach(([k, amount]) => {
        next = addResource(next, k as ResourceKey, amount || 0);
      });
      sfx('pullRare');
      notify(`Thành tựu "${ach.title}" cấp ${tierDone + 1} hoàn tất! Độ khó đã tăng lên mốc mới.`);
      markDirty();
      return next;
    });
  };

  // --- Garden & AFK Actions ---
  const handleUpdateAfk = (patch: Partial<AfkState>) => {
    setState((prev) => {
      const nextAfk: AfkState = {
        ...prev.afk,
        ...patch,
        startedAt:
          patch.enabled === true && !prev.afk.enabled ? Date.now() : prev.afk.startedAt,
      };
      markDirty();
      return { ...prev, afk: nextAfk };
    });
    if (patch.enabled === true) {
      notify('Đã bật chế độ treo máy AFK.');
      setAfkReport(undefined);
    } else if (patch.enabled === false) {
      notify('Đã tắt chế độ treo máy AFK.');
    }
  };

  const handleSow = (plantId: string, specimen?: PlantSpecimen) => {
    setState((prev) => {
      const plots = [...prev.plots];
      const eco = ensureEcosystemState(prev);
      const key = String(selectedPlot);
      const prevSoil = eco.plotSoils[key] || getPlotSoil(prev, selectedPlot);
      const rotated = applyCropRotationBonus(prevSoil, plantId);
      const nextSoil = { ...rotated, moisture: 55, lastSimulationTime: prev.t };
      plots[selectedPlot] = {
        id: plantId,
        growth: 0,
        health: 5,
        moist: 55,
        fed: prev.t - 24,
        specimenId: specimen?.id,
        mutation: specimen?.mutation || 'none',
        leafHue: specimen?.leafHue || 0,
      };
      const rotatedMsg = prevSoil.lastPlantId && prevSoil.lastPlantId !== plantId ? ' (+luân canh phục hồi đất)' : '';
      sfx('click');
      notify(
        specimen
          ? `Đã gieo ${specimen.nickname} (${MUTATIONS[specimen.mutation].name}) vào ô #${selectedPlot + 1}${rotatedMsg}.`
          : `Đã gieo ${PLANTS[plantId].n} vào ô #${selectedPlot + 1}${rotatedMsg}.`
      );
      markDirty();
      return {
        ...prev,
        plots,
        eco: { ...eco, plotSoils: { ...eco.plotSoils, [key]: nextSoil } },
      };
    });
    setView('plant');
  };

  const handleQuickSowFromBook = (plantId: string) => {
    const emptyIdx = state.plots.findIndex((p) => p === null);
    if (emptyIdx === -1) {
      notify('Khu vườn đã kín luống đất, hãy thu hoạch hoặc mở thêm ô đất.');
      return;
    }
    setSelectedPlot(emptyIdx);
    setState((prev) => {
      const plots = [...prev.plots];
      const eco = ensureEcosystemState(prev);
      const key = String(emptyIdx);
      const prevSoil = eco.plotSoils[key] || getPlotSoil(prev, emptyIdx);
      const nextSoil = { ...applyCropRotationBonus(prevSoil, plantId), moisture: 55, lastSimulationTime: prev.t };
      plots[emptyIdx] = {
        id: plantId,
        growth: 0,
        health: 5,
        moist: 55,
        fed: prev.t - 24,
      };
      return { ...prev, plots, eco: { ...eco, plotSoils: { ...eco.plotSoils, [key]: nextSoil } } };
    });
    sfx('click');
    notify(`Đã gieo ${PLANTS[plantId].n} vào ô #${emptyIdx + 1}.`);
    markDirty();
    navigate('plant');
  };

  const handleWaterPlot = () => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      if (!p || prev.water <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days) return prev;
      const moistGain = Math.round(30 * getMoistureEfficiency(prev, p.id));
      const nextMoist = Math.min(100, p.moist + moistGain);
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item ? { ...item, moist: nextMoist } : item
      );
      let eco = ensureEcosystemState(prev);
      const key = String(selectedPlot);
      const curSoil = eco.plotSoils[key] || getPlotSoil(prev, selectedPlot);
      eco = recordWaterConsumption(
        {
          ...eco,
          plotSoils: {
            ...eco.plotSoils,
            [key]: { ...curSoil, moisture: nextMoist, lastSimulationTime: prev.t },
          },
        },
        prev.day,
        1
      );
      const world = ensureWorldState({ ...prev, eco });
      eco = {
        ...eco,
        world: recordRegionalProgress(world, world.activeRegionId, { watered: 1, t: prev.t }),
      };
      sfx('water');
      markDirty();
      return {
        ...prev,
        water: prev.water - 1,
        plots,
        eco,
        weekly: { ...prev.weekly, water: (prev.weekly.water || 0) + 1 },
        stats: { ...prev.stats, totalWater: prev.stats.totalWater + 1 },
      };
    });
  };

  const handleWaterAll = () => {
    setState((prev) => {
      let water = prev.water;
      let wateredCount = 0;
      let eco = ensureEcosystemState(prev);
      const nextSoils = { ...eco.plotSoils };
      const plots = prev.plots.map((p, idx) => {
        if (!p || water <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days || p.moist >= 80) {
          return p;
        }
        water--;
        wateredCount++;
        const moistGain = Math.round(30 * getMoistureEfficiency(prev, p.id));
        const nextMoist = Math.min(100, p.moist + moistGain);
        const key = String(idx);
        const curSoil = nextSoils[key] || getPlotSoil(prev, idx);
        nextSoils[key] = { ...curSoil, moisture: nextMoist, lastSimulationTime: prev.t };
        return { ...p, moist: nextMoist };
      });
      if (wateredCount === 0) return prev;
      eco = recordWaterConsumption({ ...eco, plotSoils: nextSoils }, prev.day, wateredCount);
      sfx('water');
      notify(`Đã tưới ${wateredCount} luống đất.`);
      markDirty();
      return {
        ...prev,
        water,
        plots,
        eco,
        weekly: { ...prev.weekly, water: (prev.weekly.water || 0) + wateredCount },
        stats: { ...prev.stats, totalWater: prev.stats.totalWater + wateredCount },
      };
    });
  };

  const handleQuickSowCompatible = () => {
    setState((prev) => {
      const emptyIndices = prev.plots
        .map((p, idx) => (p === null ? idx : -1))
        .filter((idx) => idx >= 0);
      if (emptyIndices.length === 0) return prev;
      const owned = Object.keys(prev.lv);
      if (owned.length === 0) return prev;
      const curWeather = getWeatherAt(prev.t);
      const ranked = [...owned].sort((a, b) => {
        const ca = getWeatherCompatibility(a, curWeather).speedMult;
        const cb = getWeatherCompatibility(b, curWeather).speedMult;
        if (cb !== ca) return cb - ca;
        return PLANTS[b].tier - PLANTS[a].tier;
      });
      const bestPool = ranked.slice(0, Math.min(3, ranked.length));
      const plots = [...prev.plots];
      const eco = ensureEcosystemState(prev);
      const nextSoils = { ...eco.plotSoils };
      let sown = 0;
      emptyIndices.forEach((slotIdx, i) => {
        const plantId = bestPool[i % bestPool.length];
        plots[slotIdx] = {
          id: plantId,
          growth: 0,
          health: 5,
          moist: 58,
          fed: prev.t - 24,
        };
        const key = String(slotIdx);
        const curSoil = nextSoils[key] || getPlotSoil(prev, slotIdx);
        nextSoils[key] = { ...applyCropRotationBonus(curSoil, plantId), moisture: 58, lastSimulationTime: prev.t };
        sown++;
      });
      sfx('click');
      notify(`Đã gieo nhanh ${sown} luống cây hợp thời tiết ${WEATHER_INFO[curWeather].name}!`);
      markDirty();
      return { ...prev, plots, eco: { ...eco, plotSoils: nextSoils } };
    });
  };

  const harvestSingle = (prev: GameState, idx: number): { next: GameState; msg: string; matDrops: string[] } => {
    const p = prev.plots[idx];
    if (!p || p.health <= 0 || p.growth < PLANTS[p.id].days) return { next: prev, msg: '', matDrops: [] };
    const plantTier = PLANTS[p.id].tier;
    const ecoReport = evaluatePlotCompatibility(prev, idx, p.id);
    const livingPlot = prev.eco?.living?.plots?.[String(idx)];
    const pollYieldBonus = livingPlot?.pollination.needsPollination
      ? livingPlot.pollination.yieldBonusPct || 0
      : 0;
    const extraChance =
      getExtraYieldChance(prev, p.id) + Math.max(0, ecoReport?.yieldBonusPct || 0) + pollYieldBonus;
    let qty = p.health > 3 ? 2 : 1;
    if (Math.random() * 100 < extraChance) qty += 1;

    const bonusTicket = Math.random() * 100 < getBonusTicketChance(prev, p.id) ? 1 : 0;
    const totalTk = 1 + bonusTicket;

    const isGolden = Math.random() * 100 < getGoldenHarvestChance(prev, p.id);
    const goldCoin = isGolden ? Math.round(TIERS[plantTier].basePrice * 0.6) : 0;
    const goldEss = isGolden ? 6 + plantTier * 3 : 0;

    const compat = getWeatherCompatibility(p.id, getWeatherAt(prev.t));
    const isCompatHarvest = compat.level === 'ideal' || compat.level === 'good' || (ecoReport ? ecoReport.score >= 75 : false);

    const plots = [...prev.plots];
    plots[idx] = null;
    const eco = ensureEcosystemState(prev);
    const key = String(idx);
    const curSoil = eco.plotSoils[key] || getPlotSoil(prev, idx);
    const world = ensureWorldState({ ...prev, eco });
    const suit = getPlantRegionalSuitability(p.id, world.activeRegionId);
    const nextWorld = recordRegionalProgress(world, world.activeRegionId, {
      harvested: true,
      adapted: suit.isNative || (ecoReport ? ecoReport.score >= 72 : false),
      t: prev.t,
    });
    const nextEco = {
      ...eco,
      world: nextWorld,
      plotSoils: {
        ...eco.plotSoils,
        [key]: { ...applyHarvestSoilEffect(curSoil, p.id), lastSimulationTime: prev.t },
      },
    };

    let next: GameState = {
      ...prev,
      plots,
      eco: nextEco,
      tk: prev.tk + totalTk,
      coin: prev.coin + goldCoin,
      essence: prev.essence + goldEss,
      got: { ...prev.got, [p.id]: (prev.got[p.id] || 0) + qty },
      inv: { ...prev.inv, [p.id]: (prev.inv[p.id] || 0) + qty },
      done: { ...prev.done, harvestCount: (prev.done.harvestCount || 0) + 1 },
      weekly: { ...prev.weekly, harvest: (prev.weekly.harvest || 0) + 1 },
      stats: {
        ...prev.stats,
        totalHarvest: prev.stats.totalHarvest + 1,
        totalCoinEarned: prev.stats.totalCoinEarned + goldCoin,
        totalEssenceEarned: prev.stats.totalEssenceEarned + goldEss,
        totalCompatHarvest: (prev.stats.totalCompatHarvest || 0) + (isCompatHarvest ? 1 : 0),
      },
    };

    // Roll breakthrough/evolution & fertilizer crafting materials
    const dropChance = getSpecialMatDropChance(prev, p.id);
    const matDrops: string[] = [];
    if (Math.random() * 100 < dropChance) {
      const matKey: SpecialMaterialKey = Math.random() < 0.52 ? 'mineral_dust' : 'star_sap';
      next = addResource(next, matKey, 1);
      matDrops.push(SPECIAL_MATS[matKey].name);
    }
    if (Math.random() * 100 < dropChance * (plantTier >= 1 ? 0.5 : 0.25)) {
      next = addResource(next, 'chrono_shard', 1);
      matDrops.push(SPECIAL_MATS.chrono_shard.name);
    }
    if (plantTier >= 3 && Math.random() * 100 < dropChance * 0.35) {
      next = addResource(next, 'ether_dew', 1);
      matDrops.push(SPECIAL_MATS.ether_dew.name);
    }
    // Chance to drop new Skill Upgrade Materials when harvesting
    if (Math.random() * 100 < Math.min(60, 26 + plantTier * 6)) {
      const skPool: SkillMaterialKey[] = [
        'skill_special_orb',
        'skill_active_blade',
        'skill_passive_root',
        'skill_support_dew',
      ];
      const skDrop = skPool[Math.floor(Math.random() * skPool.length)];
      next = addResource(next, skDrop, 1);
      matDrops.push(SKILL_MATS[skDrop].name);
    }
    if (plantTier >= 2 && Math.random() * 100 < Math.min(35, 10 + plantTier * 5)) {
      next = addResource(next, 'skill_codex', 1);
      matDrops.push(SKILL_MATS.skill_codex.name);
    }

    const goldMsg = isGolden ? ` Thu hoạch vàng (+${goldCoin} xu, +${goldEss} tinh chất)!` : '';
    const matMsg = matDrops.length > 0 ? ` Rớt thêm: ${matDrops.join(', ')}.` : '';
    const msg = `Thu hoạch ${qty} ${PLANTS[p.id].n}, tặng ${totalTk} vé quay.${goldMsg}${matMsg}`;
    return { next, msg, matDrops };
  };

  const handleHarvestPlot = () => {
    setState((prev) => {
      const { next, msg } = harvestSingle(prev, selectedPlot);
      if (msg) {
        sfx('harvest');
        notify(msg);
        markDirty();
        setView('garden');
      }
      return next;
    });
  };

  const handleHarvestAll = () => {
    setState((prev) => {
      let cur = prev;
      let totalPlants = 0;
      const allDrops: string[] = [];
      for (let i = 0; i < cur.plots.length; i++) {
        const p = cur.plots[i];
        if (p && p.health > 0 && p.growth >= PLANTS[p.id].days) {
          const out = harvestSingle(cur, i);
          cur = out.next;
          allDrops.push(...out.matDrops);
          totalPlants++;
        }
      }
      if (totalPlants === 0) return prev;
      sfx('harvest');
      const dropHint = allDrops.length > 0 ? ` Rớt ${allDrops.length} nguyên liệu quý!` : '';
      notify(`Đã thu hoạch ${totalPlants} luống đất.${dropHint} Mang ra Chợ quê bán nhé!`);
      markDirty();
      return cur;
    });
  };

  const handlePullPlot = () => {
    setState((prev) => {
      const plots = [...prev.plots];
      plots[selectedPlot] = null;
      sfx('click');
      notify('Đã dọn sạch luống đất.');
      markDirty();
      return { ...prev, plots };
    });
    setView('garden');
  };

  const handleFeedBag = (bagId: string) => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      const bagIdx = prev.bags.findIndex((b) => b.id === bagId);
      if (!p || bagIdx === -1) return prev;
      const bag = prev.bags[bagIdx];
      if (bag.ready > prev.t || prev.t - p.fed < 24) return prev;
      const isPerfect = MATERIAL_KEYS.every((k) => bag.r[k] === PLANTS[p.id].mix[k]);
      const bags = prev.bags.filter((b) => b.id !== bagId);
      const fertMult = getFertilizerBonusMult(prev, p.id);
      const boostDays = Number(((isPerfect ? 1.2 : 0.45) * fertMult).toFixed(2));
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              fed: prev.t,
              growth: Math.min(PLANTS[item.id].days, item.growth + boostDays),
              health: Math.min(5, item.health + (isPerfect ? 0.9 : 0.25)),
            }
          : item
      );
      const eco = ensureEcosystemState(prev);
      const key = String(selectedPlot);
      const curSoil = eco.plotSoils[key] || getPlotSoil(prev, selectedPlot);
      const { nextSoil, warnings } = applyFertilizerToSoil(
        curSoil,
        getCompostSoilDelta(bag.r),
        prev.helpers?.giun_dat || 0
      );
      const warnText = warnings.length > 0 ? ` ${warnings[0]}` : '';
      sfx(isPerfect ? 'upgrade' : 'click');
      notify(
        isPerfect
          ? `Đúng công thức NPK! ${PLANTS[p.id].n} lớn vọt +${boostDays} ngày (độ màu mỡ ${nextSoil.fertility}%).${warnText}`
          : `Phân chưa hợp lắm, cây tăng nhẹ +${boostDays} ngày (độ màu mỡ ${nextSoil.fertility}%).${warnText}`
      );
      markDirty();
      return {
        ...prev,
        bags,
        plots,
        eco: { ...eco, plotSoils: { ...eco.plotSoils, [key]: { ...nextSoil, lastSimulationTime: prev.t } } },
        stats: {
          ...prev.stats,
          totalPerfectFeed: prev.stats.totalPerfectFeed + (isPerfect ? 1 : 0),
        },
      };
    });
  };

  const handleFeedUniversal = () => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      if (!p || prev.universal <= 0 || prev.t - p.fed < 24) return prev;
      const boostDays = Number((1.6 * getFertilizerBonusMult(prev, p.id)).toFixed(2));
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              fed: prev.t,
              growth: Math.min(PLANTS[item.id].days, item.growth + boostDays),
              health: Math.min(5, item.health + 1),
            }
          : item
      );
      const eco = ensureEcosystemState(prev);
      const key = String(selectedPlot);
      const curSoil = eco.plotSoils[key] || getPlotSoil(prev, selectedPlot);
      const { nextSoil, warnings } = applyFertilizerToSoil(
        curSoil,
        { n: 15, p: 15, k: 15, om: 12, phBufferToward: 6.5 },
        prev.helpers?.giun_dat || 0
      );
      const warnText = warnings.length > 0 ? ` ${warnings[0]}` : '';
      sfx('upgrade');
      notify(`Bón phân vạn năng! ${PLANTS[p.id].n} lớn nhanh +${boostDays} ngày (màu mỡ ${nextSoil.fertility}%).${warnText}`);
      markDirty();
      return {
        ...prev,
        universal: prev.universal - 1,
        plots,
        eco: { ...eco, plotSoils: { ...eco.plotSoils, [key]: { ...nextSoil, lastSimulationTime: prev.t } } },
        stats: { ...prev.stats, totalUniversalFeed: prev.stats.totalUniversalFeed + 1 },
      };
    });
  };

  const handleUseBoost = () => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      if (!p || prev.boost <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days) return prev;
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              growth: Math.min(PLANTS[item.id].days, item.growth + 2.5),
              health: Math.min(5, item.health + 0.5),
            }
          : item
      );
      sfx('upgrade');
      notify(`Dùng thuốc tăng tốc! ${PLANTS[p.id].n} tiến thêm +2.5 ngày.`);
      markDirty();
      return {
        ...prev,
        boost: prev.boost - 1,
        plots,
        stats: { ...prev.stats, totalBoostUsed: prev.stats.totalBoostUsed + 1 },
      };
    });
  };

  const handleUnlockPlot = () => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const world = ensureWorldState({ ...prev, eco });
      const activeId = world.activeRegionId;
      const rDef = REGION_DEFS[activeId];
      if (prev.plots.length >= rDef.maxPlots) return prev;
      const cost = rDef.isHomeRegion
        ? PLOT_UNLOCK_COSTS[prev.plots.length]
        : getRegionExpandPlotCost(activeId, prev.plots.length);
      if (prev.coin < cost) return prev;
      const newIdx = prev.plots.length;
      const defaultSoil = rDef.soilDistribution[newIdx % rDef.soilDistribution.length] || rDef.defaultSoil;
      const nextSoil = createPlotSoilState(newIdx, defaultSoil, 55, prev.t, prev.helpers?.giun_dat || 0);
      sfx('coin');
      notify(`Đã mở thêm ô đất #${newIdx + 1} tại ${rDef.regionName}!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - cost,
        plots: [...prev.plots, null],
        eco: { ...eco, world, plotSoils: { ...eco.plotSoils, [String(newIdx)]: nextSoil } },
      };
    });
  };

  const handleSwitchSoilType = (plotIdx: number, soilType: SoilTypeKey) => {
    setState((prev) => {
      const def = SOIL_TYPES[soilType];
      if (!def) return prev;
      const eco = ensureEcosystemState(prev);
      const key = String(plotIdx);
      const curSoil = eco.plotSoils[key] || getPlotSoil(prev, plotIdx);
      if (curSoil.soilType === soilType) return prev;
      if (prev.coin < def.switchCostCoin) {
        notify(`Cần ${def.switchCostCoin} xu để cải tạo sang ${def.name}.`);
        return prev;
      }
      const nextSoil = switchPlotSoilType(curSoil, soilType, prev.helpers?.giun_dat || 0);
      const world = ensureWorldState({ ...prev, eco });
      const nextWorld = recordRegionalProgress(world, world.activeRegionId, {
        soilSwitched: true,
        t: prev.t,
      });
      sfx('upgrade');
      notify(`Đã cải tạo ô #${plotIdx + 1} sang ${def.name} (-${def.switchCostCoin} xu).`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - def.switchCostCoin,
        eco: {
          ...eco,
          world: nextWorld,
          plotSoils: { ...eco.plotSoils, [key]: { ...nextSoil, lastSimulationTime: prev.t } },
        },
      };
    });
  };

  const handleCureThreat = (plotIdx: number) => {
    setState((prev) => {
      const p = prev.plots[plotIdx];
      if (!p || !p.threat) return prev;
      const threat = THREATS[p.threat.id];
      if (prev.coin < threat.cureCostCoin) {
        notify(`Cần ${threat.cureCostCoin} xu để xử lý ${threat.name}.`);
        return prev;
      }
      const plots = prev.plots.map((item, idx) =>
        idx === plotIdx && item
          ? {
              ...item,
              threat: null,
              health: Math.min(5, item.health + 0.5),
            }
          : item
      );
      sfx('match');
      notify(`Đã xử lý sạch ${threat.name} ở luống #${plotIdx + 1} (-${threat.cureCostCoin} xu).`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - threat.cureCostCoin,
        plots,
        stats: {
          ...prev.stats,
          totalThreatsCured: (prev.stats.totalThreatsCured || 0) + 1,
        },
      };
    });
  };

  const handleCureAllThreats = () => {
    setState((prev) => {
      let coin = prev.coin;
      let cured = 0;
      const plots = prev.plots.map((item) => {
        if (!item || !item.threat) return item;
        const cost = THREATS[item.threat.id].cureCostCoin;
        if (coin < cost) return item;
        coin -= cost;
        cured++;
        return {
          ...item,
          threat: null,
          health: Math.min(5, item.health + 0.5),
        };
      });
      if (cured === 0) {
        notify('Không đủ xu để trị sâu bệnh hoặc vườn đang sạch.');
        return prev;
      }
      sfx('match');
      notify(`Đã trị sạch sâu bệnh cho ${cured} luống đất!`);
      markDirty();
      return {
        ...prev,
        coin,
        plots,
        stats: {
          ...prev.stats,
          totalThreatsCured: (prev.stats.totalThreatsCured || 0) + cured,
        },
      };
    });
  };

  const handleUseFertilizer = (fertKey: FertilizerKey) => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      const avail = prev.fertilizers?.[fertKey] || 0;
      if (!p || avail <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days) return prev;
      const fert = FERTILIZERS[fertKey];
      const fertMult = getFertilizerBonusMult(prev, p.id);
      const boostDays = Number((fert.growthDays * fertMult).toFixed(2));
      const nextMoist = Math.max(0, Math.min(100, p.moist + fert.moistBonus));
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              fed: prev.t,
              growth: Math.min(PLANTS[item.id].days, item.growth + boostDays),
              health: Math.min(5, item.health + fert.healthGain),
              moist: nextMoist,
              threat: fert.cureThreat ? null : item.threat,
            }
          : item
      );
      const eco = ensureEcosystemState(prev);
      const key = String(selectedPlot);
      const curSoil = eco.plotSoils[key] || getPlotSoil(prev, selectedPlot);
      const { nextSoil, warnings } = applyFertilizerToSoil(
        { ...curSoil, moisture: nextMoist },
        SPECIAL_FERTILIZER_SOIL_EFFECTS[fertKey],
        prev.helpers?.giun_dat || 0
      );
      let next: GameState = {
        ...prev,
        fertilizers: { ...(prev.fertilizers || { chem_fast: 0, bio_shield: 0, mineral_gold: 0, organic_prime: 0 }), [fertKey]: avail - 1 },
        plots,
        eco: { ...eco, plotSoils: { ...eco.plotSoils, [key]: { ...nextSoil, lastSimulationTime: prev.t } } },
        done: { ...prev.done, fertUseCount: (prev.done.fertUseCount || 0) + 1 },
        weekly: { ...prev.weekly, specialFert: (prev.weekly.specialFert || 0) + 1 },
        stats: {
          ...prev.stats,
          totalSpecialFertUsed: (prev.stats.totalSpecialFertUsed || 0) + 1,
        },
      };
      let bonusTxt = '';
      if (Math.random() * 100 < fert.dropBonusPct) {
        const dropKey: SpecialMaterialKey = Math.random() < 0.6 ? 'star_sap' : 'chrono_shard';
        next = addResource(next, dropKey, 1);
        bonusTxt = ` Rớt thêm 1 ${SPECIAL_MATS[dropKey].name}!`;
      }
      const warnTxt = warnings.length > 0 ? ` ${warnings[0]}` : '';
      sfx('upgrade');
      notify(`Đã bón ${fert.name}: +${boostDays} ngày (độ màu mỡ ${nextSoil.fertility}%).${bonusTxt}${warnTxt}`);
      markDirty();
      return next;
    });
  };

  const handleAdoptHelper = (helperKey: HelperKey) => {
    setState((prev) => {
      const hDef = HELPERS[helperKey];
      const owned = prev.helpers[helperKey] || 0;
      if (owned >= hDef.maxCount) return prev;
      const cost = Math.round(hDef.costCoin * (1 + owned * 0.35));
      if (prev.coin < cost) {
        notify(`Cần ${cost} xu để đón thêm ${hDef.name}.`);
        return prev;
      }
      sfx('upgrade');
      notify(`Đã đón thêm ${hDef.name} về hỗ trợ luống đất (${owned + 1}/${hDef.maxCount}).`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - cost,
        helpers: {
          ...prev.helpers,
          [helperKey]: owned + 1,
        },
      };
    });
  };

  const handleBuildOrUpgradeHabitat = (habitatKey: HabitatKey) => {
    setState((prev) => {
      const def = HABITAT_DEFS[habitatKey];
      const eco = ensureEcosystemState(prev);
      const living = ensureLivingEcosystemState({ ...prev, eco });
      const curLevel = living.habitats[habitatKey]?.level || 0;
      if (curLevel >= def.maxLevel) return prev;
      const cost = getHabitatUpgradeCost(habitatKey, curLevel);
      if (prev.coin < cost) {
        notify(`Cần ${cost} xu để ${curLevel === 0 ? 'xây dựng' : 'nâng cấp'} ${def.name}.`);
        return prev;
      }
      const { nextLiving, newLevel } = buildOrUpgradeHabitat(living, habitatKey);
      const world = ensureWorldState({ ...prev, eco: { ...eco, living } });
      const nextWorld = recordRegionalProgress(world, world.activeRegionId, {
        habitatBuilt: curLevel === 0,
        t: prev.t,
      });
      sfx('upgrade');
      notify(
        curLevel === 0
          ? `Đã xây dựng ${def.name} (cấp ${newLevel}).`
          : `Đã nâng cấp ${def.name} lên cấp ${newLevel}/${def.maxLevel}.`
      );
      markDirty();
      return {
        ...prev,
        coin: prev.coin - cost,
        eco: {
          ...eco,
          living: nextLiving,
          world: nextWorld,
        },
      };
    });
  };

  const handleSelectRegion = (regionId: RegionKey) => {
    setState((prev) => {
      const next = switchActiveRegion(prev, regionId);
      if (next === prev) return prev;
      sfx('click');
      notify(`Đã di chuyển đến ${REGION_DEFS[regionId].regionName}.`);
      markDirty();
      return next;
    });
    setSelectedPlot(0);
  };

  const handleUnlockRegion = (regionId: RegionKey) => {
    setState((prev) => {
      const next = unlockRegion(prev, regionId);
      if (!next) {
        notify('Chưa đủ điều kiện mở khóa vùng đất này.');
        return prev;
      }
      sfx('upgrade');
      notify(`Đã mở khóa vùng đất mới: ${REGION_DEFS[regionId].regionName}!`);
      markDirty();
      return next;
    });
  };

  const handleClaimRegionMission = (regionId: RegionKey, missionId: string) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const world = ensureWorldState({ ...prev, eco });
      const region = world.regions[regionId];
      if (!region) return prev;
      const mDef = REGION_MISSIONS[regionId].find((m) => m.missionId === missionId);
      const mProg = region.missions[missionId];
      if (!mDef || !mProg || !mProg.completed || mProg.claimed) return prev;

      const nextMasteryXp = region.regionalMasteryXp + mDef.reward.masteryXp;
      const updatedRegion = {
        ...region,
        regionalMasteryXp: nextMasteryXp,
        regionalMasteryLevel: getMasteryLevelFromXp(nextMasteryXp),
        missions: {
          ...region.missions,
          [missionId]: { ...mProg, claimed: true },
        },
      };
      sfx('coin');
      notify(`Đã nhận thưởng nhiệm vụ vùng: ${mDef.title}!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin + (mDef.reward.coin || 0),
        tk: prev.tk + (mDef.reward.tk || 0),
        essence: prev.essence + (mDef.reward.essence || 0),
        universal: prev.universal + (mDef.reward.universal || 0),
        eco: {
          ...eco,
          world: {
            ...world,
            regions: {
              ...world.regions,
              [regionId]: updatedRegion,
            },
          },
        },
      };
    });
  };

  // --- P4 Botanical Research Center Actions (never mutate plots/soil/inventory) ---
  const handleDiscoverResearchArticle = (articleId: string) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureResearchState({ ...prev, eco });
      const next = recordArticleDiscovered(cur, articleId, prev.t);
      if (next === cur) return prev;
      sfx('coin');
      notify('Đã hoàn thành bài nghiên cứu mới!');
      markDirty();
      return { ...prev, eco: { ...eco, research: next } };
    });
  };

  const handleSaveResearchExperiment = (run: ExperimentRunRecord) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureResearchState({ ...prev, eco });
      const next = recordExperimentRun(cur, run);
      sfx('upgrade');
      notify(`Đã lưu thí nghiệm vào Nhật ký: ${run.title}`);
      markDirty();
      return { ...prev, eco: { ...eco, research: next } };
    });
  };

  const handleMarkSpeciesResearch = (
    plantId: string,
    field: 'anatomyStudied' | 'physiologyStudied' | 'ecologyStudied'
  ) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureResearchState({ ...prev, eco });
      const next = recordSpeciesResearch(cur, plantId, field, prev.t);
      if (next === cur) return prev;
      sfx('click');
      notify('Đã cập nhật hồ sơ nghiên cứu mẫu vật.');
      markDirty();
      return { ...prev, eco: { ...eco, research: next } };
    });
  };

  // --- P5 Genetic Research & Seed Bank Actions (never duplicate items or auto-max genes) ---
  const handleSaveBreedingLine = (line: BreedingLineRecord) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureGeneticsState({ ...prev, eco });
      const next = saveBreedingLine(cur, line);
      if (next === cur) return prev;
      sfx('upgrade');
      notify(`Đã lưu dòng chọn lọc: ${line.name}`);
      markDirty();
      return { ...prev, eco: { ...eco, genetics: next } };
    });
  };

  const handleAddSeedBank = (entry: SeedBankEntry) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureGeneticsState({ ...prev, eco });
      const next = addSeedBankEntry(cur, entry);
      if (next === cur) {
        notify('Mẫu giống tương tự đã có trong Ngân hàng hạt giống.');
        return prev;
      }
      sfx('click');
      notify(`Đã lưu bản tham chiếu vào Ngân hàng hạt giống: ${entry.label}`);
      markDirty();
      return { ...prev, eco: { ...eco, genetics: next } };
    });
  };

  const handleRemoveSeedBank = (entryId: string) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureGeneticsState({ ...prev, eco });
      const next = removeSeedBankEntry(cur, entryId);
      sfx('click');
      markDirty();
      return { ...prev, eco: { ...eco, genetics: next } };
    });
  };

  const handleRecordGeneticSimulation = (sim: GeneticSimulationRecord) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureGeneticsState({ ...prev, eco });
      const nextGen = recordGeneticSimulation(cur, sim);
      const resCur = ensureResearchState({ ...prev, eco });
      const nextJournal = [
        {
          id: `gsim-${sim.simId}`,
          kind: 'experiment' as const,
          title: `Di truyền: ${sim.experimentType}`,
          detail: sim.summary,
          timestamp: sim.createdAt,
        },
        ...resCur.journal.filter((j) => j.id !== `gsim-${sim.simId}`),
      ].slice(0, 30);
      sfx('click');
      notify('Đã lưu mô phỏng di truyền vào Nhật ký nghiên cứu.');
      markDirty();
      return {
        ...prev,
        eco: {
          ...eco,
          genetics: nextGen,
          research: { ...resCur, journal: nextJournal },
        },
      };
    });
  };

  const handleClaimConservationMission = (missionId: string) => {
    setState((prev) => {
      const eco = ensureEcosystemState(prev);
      const cur = ensureGeneticsState({ ...prev, eco });
      if (cur.conservationClaimed.includes(missionId)) return prev;
      const mDef = CONSERVATION_MISSIONS.find((m) => m.id === missionId);
      if (!mDef) return prev;
      const div = calculateGeneticDiversityIndex(prev);
      if (!mDef.check(prev, cur, div).met) return prev;
      sfx('coin');
      notify(`Đã nhận thưởng bảo tồn: ${mDef.title}!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin + mDef.reward.coin,
        essence: prev.essence + mDef.reward.essence,
        eco: {
          ...eco,
          genetics: {
            ...cur,
            conservationClaimed: [...cur.conservationClaimed, missionId],
          },
        },
      };
    });
  };

  // --- Compost Actions ---
  const handleCompost = (recipe: Record<MaterialKey, number>) => {
    setState((prev) => {
      if (!MATERIAL_KEYS.every((k) => prev.m[k] >= recipe[k])) return prev;
      const nextM = { ...prev.m };
      MATERIAL_KEYS.forEach((k) => {
        nextM[k] -= recipe[k];
      });
      sfx('click');
      notify('Đã đem ủ mẻ phân mới (24 giờ hoàn tất).');
      markDirty();
      return {
        ...prev,
        m: nextM,
        bags: [
          ...prev.bags,
          { id: `bag-${Date.now()}-${Math.random()}`, r: recipe, ready: prev.t + 24 },
        ],
        done: { ...prev.done, mixCount: (prev.done.mixCount || 0) + 1 },
        weekly: { ...prev.weekly, mix: (prev.weekly.mix || 0) + 1 },
        stats: { ...prev.stats, totalCompost: prev.stats.totalCompost + 1 },
      };
    });
  };

  const handleCraftFertilizer = (fertKey: FertilizerKey) => {
    setState((prev) => {
      const fert = FERTILIZERS[fertKey];
      if (!hasEnoughCost(prev, fert.cost)) return prev;
      let next = prev;
      for (const [k, qty] of Object.entries(fert.cost)) {
        next = addResource(next, k as ResourceKey, -(qty || 0));
      }
      next = addResource(next, fertKey, 1);
      sfx('upgrade');
      notify(`Đã chế tạo +1 ${fert.name}! Có thể mang bón ngay trong khu vườn.`);
      markDirty();
      return {
        ...next,
        weekly: { ...next.weekly, mix: (next.weekly.mix || 0) + 1 },
        stats: { ...next.stats, totalCompost: next.stats.totalCompost + 1 },
      };
    });
  };

  const handleSpeedUpBag = (bagId: string) => {
    setState((prev) => {
      if (prev.coin < 10) return prev;
      sfx('upgrade');
      notify('Mẻ phân đã ủ xong, có thể mang đi bón ngay.');
      markDirty();
      return {
        ...prev,
        coin: prev.coin - 10,
        bags: prev.bags.map((b) => (b.id === bagId ? { ...b, ready: prev.t } : b)),
      };
    });
  };

  const handleDiscardBag = (bagId: string) => {
    setState((prev) => ({
      ...prev,
      bags: prev.bags.filter((b) => b.id !== bagId),
    }));
    markDirty();
  };

  // --- Puzzle Actions ---
  const handleWinMemory = (firstTimeToday: boolean) => {
    setState((prev) => {
      sfx('harvest');
      markDirty();
      const nextStreak = prev.puzzleStreak + 1;
      if (firstTimeToday) {
        notify('Hoàn thành lật thẻ! Nhận 1 vé quay, 3 nước, 15 xu và mỗi nguyên liệu +1.');
        return {
          ...prev,
          tk: prev.tk + 1,
          water: prev.water + 3,
          coin: prev.coin + 15,
          m: { co: prev.m.co + 1, xuong: prev.m.xuong + 1, chuoi: prev.m.chuoi + 1 },
          puzzleStreak: nextStreak,
          done: { ...prev.done, mem: true },
          stats: {
            ...prev.stats,
            totalMemoryWin: prev.stats.totalMemoryWin + 1,
            totalCoinEarned: prev.stats.totalCoinEarned + 15,
            maxPuzzleStreak: Math.max(prev.stats.maxPuzzleStreak, nextStreak),
          },
        };
      }
      notify('Hoàn thành ván tự do! Hôm nay bạn đã nhận thưởng rồi.');
      return {
        ...prev,
        puzzleStreak: nextStreak,
        stats: {
          ...prev.stats,
          totalMemoryWin: prev.stats.totalMemoryWin + 1,
          maxPuzzleStreak: Math.max(prev.stats.maxPuzzleStreak, nextStreak),
        },
      };
    });
  };

  const handleAnswerRiddle = (correct: boolean, correctName: string, firstTimeToday: boolean) => {
    setState((prev) => {
      markDirty();
      if (correct) {
        sfx('match');
        const nextStreak = prev.puzzleStreak + 1;
        if (firstTimeToday) {
          notify(`Đúng là ${correctName}! Nhận 2 giọt nước và 12 xu.`);
          return {
            ...prev,
            water: prev.water + 2,
            coin: prev.coin + 12,
            puzzleStreak: nextStreak,
            done: { ...prev.done, riddle: true },
            stats: {
              ...prev.stats,
              totalRiddleRight: prev.stats.totalRiddleRight + 1,
              totalCoinEarned: prev.stats.totalCoinEarned + 12,
              maxPuzzleStreak: Math.max(prev.stats.maxPuzzleStreak, nextStreak),
            },
          };
        }
        notify(`Đúng rồi, ${correctName}!`);
        return {
          ...prev,
          puzzleStreak: nextStreak,
          stats: {
            ...prev.stats,
            totalRiddleRight: prev.stats.totalRiddleRight + 1,
            maxPuzzleStreak: Math.max(prev.stats.maxPuzzleStreak, nextStreak),
          },
        };
      }
      sfx('wrong');
      notify(`Đáp án đúng là ${correctName}.`);
      return { ...prev, puzzleStreak: 0 };
    });
  };

  const handleAnswerNpk = (correct: boolean, correctFormula: string, firstTimeToday: boolean) => {
    setState((prev) => {
      markDirty();
      if (correct) {
        sfx('match');
        const nextStreak = prev.puzzleStreak + 1;
        if (firstTimeToday) {
          notify('Ghép công thức chính xác! Nhận mỗi nguyên liệu +2 và 10 xu.');
          return {
            ...prev,
            coin: prev.coin + 10,
            m: { co: prev.m.co + 2, xuong: prev.m.xuong + 2, chuoi: prev.m.chuoi + 2 },
            puzzleStreak: nextStreak,
            done: { ...prev.done, npk: true },
            stats: {
              ...prev.stats,
              totalNpkRight: prev.stats.totalNpkRight + 1,
              totalCoinEarned: prev.stats.totalCoinEarned + 10,
              maxPuzzleStreak: Math.max(prev.stats.maxPuzzleStreak, nextStreak),
            },
          };
        }
        notify('Chính xác!');
        return {
          ...prev,
          puzzleStreak: nextStreak,
          stats: {
            ...prev.stats,
            totalNpkRight: prev.stats.totalNpkRight + 1,
            maxPuzzleStreak: Math.max(prev.stats.maxPuzzleStreak, nextStreak),
          },
        };
      }
      sfx('wrong');
      notify(`Công thức hợp nhất là: ${correctFormula}.`);
      return { ...prev, puzzleStreak: 0 };
    });
  };

  // --- Gacha Actions ---
  const handleRollGacha = (count: 1 | 10, featured: boolean) => {
    if (state.tk < count) return;
    const { nextState, results } = performGachaRolls(state, count, featured);
    setState(nextState);
    setLastGachaResults(results);
    markDirty();

    const bestTier = Math.max(...results.map((r) => r.tier));
    if (bestTier >= 4) sfx('pullMythic');
    else if (bestTier >= 2) sfx('pullRare');
    else sfx('pullCommon');

    const newCount = results.filter((r) => !r.isShard && r.isNew).length;
    const shardCount = results.filter((r) => r.isShard).length;
    const shardTxt = shardCount > 0 ? ` · ${shardCount} mảnh ghép` : '';
    notify(
      newCount > 0
        ? `Quay ${count} thẻ hoàn tất: mở khoá ${newCount} giống cây mới${shardTxt}!`
        : `Quay ${count} thẻ hoàn tất${shardTxt || ': nhận thẻ trùng để nâng cấp gen'}.`
    );
  };

  const handleCraftShards = (plantId: string) => {
    setState((prev) => {
      const out = craftCardFromShards(prev, plantId);
      if (!out) return prev;
      sfx('upgrade');
      notify(
        out.isNew
          ? `Ghép thành công thẻ mới: ${PLANTS[plantId].n}!`
          : `Ghép thành công +1 thẻ trùng ${PLANTS[plantId].n} để nâng gen!`
      );
      markDirty();
      return out.nextState;
    });
  };

  const handleBreakthrough = (plantId: string) => {
    setState((prev) => {
      const out = performBreakthrough(prev, plantId);
      if (!out) return prev;
      sfx('pullMythic');
      notify(
        `Đột phá bậc ${out.newLevel}/3 cho ${PLANTS[plantId].n}! Thuộc tính đặc biệt: ${out.specialTrait.name}.`
      );
      markDirty();
      return out.nextState;
    });
  };

  const handleEvolution = (plantId: string) => {
    setState((prev) => {
      const out = performEvolution(prev, plantId);
      if (!out) return prev;
      sfx('pullMythic');
      notify(`Tiến hoá thành công! ${PLANTS[plantId].n} đạt ${out.newStars}★!`);
      markDirty();
      return out.nextState;
    });
  };

  const handleUpgradePlantLevel = (plantId: string, steps: number) => {
    setState((prev) => {
      const def = PLANTS[plantId];
      if (!def || !prev.lv[plantId]) return prev;
      const curLv = getPlantLevel(prev, plantId);
      if (curLv >= MAX_PLANT_LEVEL) return prev;
      const batch = getBatchLevelUpCost(curLv, steps, def.tier);
      if (batch.steps <= 0 || prev.coin < batch.coin || prev.essence < batch.essence) return prev;
      sfx('upgrade');
      notify(
        `Đã nâng ${def.n} từ Lv.${curLv} lên Lv.${batch.targetLevel}/${MAX_PLANT_LEVEL}!`
      );
      markDirty();
      return {
        ...prev,
        coin: prev.coin - batch.coin,
        essence: prev.essence - batch.essence,
        plantLv: {
          ...(prev.plantLv || {}),
          [plantId]: batch.targetLevel,
        },
      };
    });
  };

  const handleToggleBattleDeck = (plantId: string) => {
    setState((prev) => {
      if (!PLANTS[plantId] || !prev.lv[plantId]) return prev;
      const cur = Array.isArray(prev.battleDeck) ? prev.battleDeck.filter((id) => Boolean(PLANTS[id]) && Boolean(prev.lv[id])) : [];
      if (cur.includes(plantId)) {
        markDirty();
        return { ...prev, battleDeck: cur.filter((id) => id !== plantId) };
      }
      if (cur.length >= MAX_BATTLE_DECK) {
        notify(`Đội hình tối đa ${MAX_BATTLE_DECK} thẻ bài. Hãy gỡ bớt 1 cây trước.`);
        return prev;
      }
      sfx('click');
      markDirty();
      return { ...prev, battleDeck: [...cur, plantId] };
    });
  };

  const handleUpgradeSkill = (plantId: string, skillIdx: number) => {
    setState((prev) => {
      const def = PLANTS[plantId];
      if (!def || !prev.lv[plantId] || skillIdx < 0 || skillIdx > 3) return prev;
      const curLvs = [...getPlantSkillLevels(prev, plantId)] as SkillLevels;
      const curLv = curLvs[skillIdx];
      if (curLv >= MAX_SKILL_LEVEL) return prev;
      const kind = SKILL_KINDS[skillIdx];
      const cost = getSkillUpgradeCost(kind, curLv);
      if (!cost || !hasEnoughCost(prev, cost)) return prev;

      let next: GameState = { ...prev };
      for (const [rk, qty] of Object.entries(cost) as Array<[ResourceKey, number]>) {
        if (qty > 0) next = addResource(next, rk, -qty);
      }
      curLvs[skillIdx] = curLv + 1;
      next.skillLv = { ...(next.skillLv || {}), [plantId]: curLvs };
      sfx('upgrade');
      notify(`Đã nâng cấp kĩ năng ${def.n} lên Lv.${curLv + 1}/${MAX_SKILL_LEVEL}!`);
      markDirty();
      return next;
    });
  };

  const handleClaimBattleRewards = (
    stageIndex: number,
    rewards: Partial<Record<ResourceKey, number>>,
    isFirstClear: boolean
  ) => {
    setState((prev) => {
      let next: GameState = { ...prev };
      let coinGain = 0;
      let essenceGain = 0;
      for (const [rk, rawQty] of Object.entries(rewards) as Array<[ResourceKey, number]>) {
        const qty = Math.max(0, Math.round(rawQty || 0));
        if (qty <= 0) continue;
        next = addResource(next, rk, qty);
        if (rk === 'coin') coinGain += qty;
        if (rk === 'essence') essenceGain += qty;
      }
      const prevCleared = Array.isArray(prev.stats.battleCleared) ? prev.stats.battleCleared : [];
      const clearedSet = new Set(prevCleared);
      clearedSet.add(stageIndex);
      next.stats = {
        ...next.stats,
        battleCleared: Array.from(clearedSet).sort((a, b) => a - b),
        battleWins: (prev.stats.battleWins || 0) + 1,
        totalCoinEarned: (next.stats.totalCoinEarned || 0) + coinGain,
        totalEssenceEarned: (next.stats.totalEssenceEarned || 0) + essenceGain,
      };
      sfx(isFirstClear ? 'pullMythic' : 'harvest');
      notify(
        isFirstClear
          ? `Vượt lần đầu Ải #${stageIndex}! Đã nhận 100% thưởng chiến thắng.`
          : `Chiến thắng Ải #${stageIndex}! Đã nhận thưởng càn quét (35%).`
      );
      markDirty();
      return next;
    });
  };

  // --- Book & Gene Upgrade Actions ---
  const handleUpgradeTrait = (plantId: string, traitIdx: number) => {
    setState((prev) => {
      const levels = [...getTraitLevels(prev, plantId)] as TraitLevels;
      const curLv = levels[traitIdx];
      const need = getUpgradeCost(curLv);
      if (curLv >= 5 || (prev.dup[plantId] || 0) < need) return prev;
      levels[traitIdx] = curLv + 1;
      sfx('upgrade');
      notify(`Đã nâng ${TRAITS[traitIdx].name} cho ${PLANTS[plantId].n} lên cấp ${curLv + 1}!`);
      markDirty();
      return {
        ...prev,
        lv: { ...prev.lv, [plantId]: levels },
        dup: { ...prev.dup, [plantId]: (prev.dup[plantId] || 0) - need },
        weekly: { ...prev.weekly, upgrade: (prev.weekly.upgrade || 0) + 1 },
        stats: { ...prev.stats, totalUpgrade: prev.stats.totalUpgrade + 1 },
      };
    });
  };

  const handleRecycleDup = (plantId: string, qty: number) => {
    setState((prev) => {
      const avail = prev.dup[plantId] || 0;
      const take = Math.min(avail, qty);
      if (take <= 0) return prev;
      const gain = TIERS[PLANTS[plantId].tier].recycleEssence * take;
      sfx('coin');
      notify(`Đã tách ${take} thẻ trùng ${PLANTS[plantId].n}, nhận +${gain} tinh chất cây.`);
      markDirty();
      return {
        ...prev,
        essence: prev.essence + gain,
        dup: { ...prev.dup, [plantId]: avail - take },
        stats: {
          ...prev.stats,
          totalRecycle: prev.stats.totalRecycle + take,
          totalEssenceEarned: prev.stats.totalEssenceEarned + gain,
        },
      };
    });
  };

  // --- Crossbreeding, Extraction & Grafting Actions ---
  const handleCrossbreed = (
    parentA: string,
    parentB: string,
    options?: {
      parentASpecimenId?: string;
      parentBSpecimenId?: string;
      mutationItem?: MutationItemKey | null;
    }
  ) => {
    if (parentA === parentB || state.coin < 35 || state.water < 2) return;
    const breederName = activeIdentity?.displayName || 'Nhà làm vườn';
    const outcome = performCrossbreed(state, parentA, parentB, {
      ...options,
      breederName,
    });
    setState(outcome.nextState);
    setLastBreed({
      resultId: outcome.resultId,
      isNew: outcome.isNew,
      isRecipe: outcome.isRecipe,
      bonusTraitUp: outcome.bonusTraitUp,
      mutation: outcome.mutation,
      specimen: outcome.specimen,
    });
    markDirty();
    sfx(outcome.mutation !== 'none' || outcome.isRecipe ? 'pullMythic' : 'breed');
    const mutTxt = outcome.mutation !== 'none' ? ` · Đột biến ${MUTATIONS[outcome.mutation].name}!` : '';
    notify(
      outcome.isRecipe
        ? `Lai tạo thành công giống đặc biệt: ${PLANTS[outcome.resultId].n}${mutTxt}`
        : `Lai giống ra ${outcome.specimen.nickname}${mutTxt}`
    );
  };

  const handleExtractGene = (payload: {
    sourceSpecies: string;
    kind: GeneExtract['kind'];
    traitIdx?: number;
    mutation?: MutationKey;
    leafHue?: number;
    power: number;
  }) => {
    setState((prev) => {
      if (prev.coin < 40 || prev.essence < 12) return prev;
      const ext: GeneExtract = {
        id: `ext-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        sourceSpecies: payload.sourceSpecies,
        sourceName: PLANTS[payload.sourceSpecies]?.n || 'Cây quý',
        kind: payload.kind,
        traitIdx: payload.traitIdx,
        mutation: payload.mutation,
        leafHue: payload.leafHue,
        power: payload.power,
        createdAt: Date.now(),
      };
      sfx('upgrade');
      notify('Đã chiết xuất thành công 1 Ống gen mới vào kho phòng thí nghiệm!');
      markDirty();
      return {
        ...prev,
        coin: prev.coin - 40,
        essence: prev.essence - 12,
        geneExtracts: [ext, ...(prev.geneExtracts || [])].slice(0, 40),
      };
    });
  };

  const handleGraftGene = (extractId: string, targetSpecimenId: string) => {
    setState((prev) => {
      if (prev.coin < 30 || prev.essence < 8) return prev;
      const ext = (prev.geneExtracts || []).find((e) => e.id === extractId);
      const spec = (prev.specimens || []).find((s) => s.id === targetSpecimenId);
      if (!ext || !spec) return prev;

      const chance = Math.min(96, 76 + getPollinatorBonus(prev).inheritPct);
      const ok = Math.random() * 100 < chance;
      const geneExtracts = (prev.geneExtracts || []).filter((e) => e.id !== extractId);

      if (!ok) {
        sfx('wrong');
        notify('Cấy ghép chưa tương thích lần này — thử thêm ong/bướm hỗ trợ nhé!');
        markDirty();
        return {
          ...prev,
          coin: prev.coin - 30,
          essence: prev.essence - 8,
          geneExtracts,
        };
      }

      const specimens = prev.specimens.map((item) => {
        if (item.id !== targetSpecimenId) return item;
        const nextTraits = [...item.traits] as TraitLevels;
        let nextMut = item.mutation;
        let nextHue = item.leafHue;
        if (ext.kind === 'trait' && ext.traitIdx !== undefined) {
          nextTraits[ext.traitIdx] = Math.min(5, nextTraits[ext.traitIdx] + 1);
        } else if (ext.kind === 'mutation' && ext.mutation) {
          nextMut = ext.mutation;
        } else if (ext.kind === 'leaf_tint' && ext.leafHue !== undefined) {
          nextHue = ext.leafHue;
        }
        return {
          ...item,
          traits: nextTraits,
          mutation: nextMut,
          leafHue: nextHue,
          mutationRate: Math.min(100, item.mutationRate + (ext.kind === 'mutation' ? 18 : 6)),
        };
      });

      sfx('pullRare');
      notify(`Cấy ghép gen thành công vào ${spec.nickname}!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - 30,
        essence: prev.essence - 8,
        geneExtracts,
        specimens,
      };
    });
  };

  // --- Seed Market (Local Simulation) ---
  const handleBuyNpcSeedOffer = (offer: SeedListing) => {
    setState((prev) => {
      if (offer.sold || prev.coin < offer.price) return prev;
      const spec = offer.specimen;
      const lv = prev.lv[spec.speciesId] ? prev.lv : { ...prev.lv, [spec.speciesId]: [0, 0, 0, 0, 0, 0, 0, 0] as TraitLevels };
      sfx('coin');
      notify(`Đã mua gói hạt ${spec.nickname} (lai bởi ${spec.breederName})!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - offer.price,
        lv,
        specimens: [spec, ...(prev.specimens || [])].slice(0, 50),
        npcSeedOffers: prev.npcSeedOffers.map((o) => (o.id === offer.id ? { ...o, sold: true } : o)),
      };
    });
  };

  const handleListSpecimen = (specimenId: string, price: number) => {
    setState((prev) => {
      const spec = prev.specimens.find((s) => s.id === specimenId);
      if (!spec || spec.listed || spec.isLegacy || spec.inAuction) return prev;
      const listing: SeedListing = {
        id: `list-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        sellerName: spec.breederName,
        isPlayer: true,
        specimen: spec,
        price,
        createdDay: prev.day,
        sold: false,
      };
      sfx('click');
      notify(`Đã đóng gói & đăng bán ${spec.nickname} giá ${price} xu.`);
      markDirty();
      return {
        ...prev,
        specimens: prev.specimens.map((s) => (s.id === specimenId ? { ...s, listed: true } : s)),
        seedListings: [listing, ...(prev.seedListings || [])].slice(0, 20),
      };
    });
  };

  const handleQuickSellSpecimen = (specimenId: string, price: number) => {
    setState((prev) => {
      const spec = prev.specimens.find((s) => s.id === specimenId);
      if (!spec || spec.listed || spec.isLegacy || spec.inAuction) return prev;
      sfx('coin');
      notify(`Đã bán nhanh hạt ${spec.nickname} cho thương lái: +${price} xu!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin + price,
        specimens: prev.specimens.filter((s) => s.id !== specimenId),
        stats: {
          ...prev.stats,
          totalCoinEarned: prev.stats.totalCoinEarned + price,
          totalSold: prev.stats.totalSold + 1,
        },
      };
    });
  };

  const handleClaimListing = (listingId: string) => {
    setState((prev) => {
      const listing = prev.seedListings.find((l) => l.id === listingId && l.sold);
      if (!listing) return prev;
      const gain = listing.soldCoin || listing.price;
      sfx('coin');
      notify(`Nhận +${gain} xu từ gói hạt giống ${listing.specimen.nickname}!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin + gain,
        seedListings: prev.seedListings.filter((l) => l.id !== listingId),
        specimens: prev.specimens.filter((s) => s.id !== listing.specimen.id),
        stats: {
          ...prev.stats,
          totalCoinEarned: prev.stats.totalCoinEarned + gain,
          totalSold: prev.stats.totalSold + 1,
        },
      };
    });
  };

  const handleCancelListing = (listingId: string) => {
    setState((prev) => {
      const listing = prev.seedListings.find((l) => l.id === listingId && !l.sold);
      if (!listing) return prev;
      sfx('click');
      notify(`Đã rút gói hạt ${listing.specimen.nickname} về vườn.`);
      markDirty();
      return {
        ...prev,
        seedListings: prev.seedListings.filter((l) => l.id !== listingId),
        specimens: prev.specimens.map((s) => (s.id === listing.specimen.id ? { ...s, listed: false } : s)),
      };
    });
  };

  // --- Exhibition & Auction Actions ---
  const handleEnterExhibition = (specimenId: string) => {
    setState((prev) => {
      if (prev.exhibition.enteredToday) return prev;
      const spec = prev.specimens.find((s) => s.id === specimenId);
      if (!spec) return prev;
      const theme = getDailyExhibitionTheme(prev.day);
      const { total } = evaluateExhibitionScore(spec, theme.id);
      const rivals = generateExhibitionRivals(prev.day, theme.id);
      const playerEntry = {
        rank: 0,
        ownerName: activeIdentity?.displayName || 'Bạn',
        plantName: PLANTS[spec.speciesId]?.n || 'Cây quý',
        speciesId: spec.speciesId,
        mutation: spec.mutation,
        generation: spec.generation,
        score: total,
        isPlayer: true,
      };
      const ranked = [...rivals, playerEntry]
        .sort((a, b) => b.score - a.score)
        .map((e, i) => ({ ...e, rank: i + 1 }));
      const myRank = ranked.find((e) => e.isPlayer)?.rank || 5;

      let next: GameState = {
        ...prev,
        exhibition: {
          ...prev.exhibition,
          enteredToday: true,
          lastEntries: ranked,
          lastRank: myRank,
          trophies: prev.exhibition.trophies + (myRank === 1 ? 1 : 0),
        },
      };
      if (myRank === 1) {
        next = addResource(next, 'coin', 200);
        next = addResource(next, 'tk', 2);
        next = addResource(next, 'crystal_dew', 1);
        sfx('pullMythic');
        notify(`Vô địch triển lãm (${total} đ)! Nhận 1 Cúp, 200 xu, 2 vé quay & 1 Tinh Thể Sương!`);
      } else if (myRank === 2) {
        next = addResource(next, 'coin', 120);
        next = addResource(next, 'tk', 1);
        sfx('pullRare');
        notify(`Á quân triển lãm Hạng #2 (${total} đ)! Nhận 120 xu và 1 vé quay.`);
      } else if (myRank === 3) {
        next = addResource(next, 'coin', 80);
        next = addResource(next, 'essence', 20);
        sfx('match');
        notify(`Hạng #3 triển lãm (${total} đ)! Nhận 80 xu và 20 tinh chất.`);
      } else {
        next = addResource(next, 'coin', 35);
        sfx('click');
        notify(`Dự thi Hạng #${myRank} (${total} đ). Tặng 35 xu khuyến khích!`);
      }
      markDirty();
      return next;
    });
  };

  const handleStartAuction = (specimenId: string) => {
    setState((prev) => {
      const spec = prev.specimens.find((s) => s.id === specimenId);
      if (!spec || spec.listed || spec.isLegacy || prev.exhibition.auction) return prev;
      const startBid = Math.round(getSpecimenPrice(spec) * 0.9);
      sfx('click');
      notify(`Đã đưa ${spec.nickname} lên sàn đấu giá (khởi điểm ${startBid} xu).`);
      markDirty();
      return {
        ...prev,
        specimens: prev.specimens.map((s) => (s.id === specimenId ? { ...s, inAuction: true } : s)),
        exhibition: {
          ...prev.exhibition,
          auction: {
            specimenId,
            currentBid: startBid,
            round: 0,
            maxRounds: 4,
            highestBidder: 'Giá khởi điểm',
            bids: [],
            status: 'active',
          },
        },
      };
    });
  };

  const handleNextBid = () => {
    setState((prev) => {
      const auc = prev.exhibition.auction;
      if (!auc || auc.round >= auc.maxRounds) return prev;
      const bidder = COLLECTOR_NAMES[Math.floor(Math.random() * COLLECTOR_NAMES.length)];
      const bump = 1.12 + Math.random() * 0.16;
      const nextAmount = Math.round(auc.currentBid * bump);
      const notes = [
        'Rất thích bộ gen thuần chủng này!',
        'Trả thêm để bổ sung vào bộ sưu tập quý.',
        'Cây đẹp quá, nhất định phải đấu thắng!',
        'Sẵn sàng chi mạnh cho biến thể hiếm.',
      ];
      sfx('coin');
      markDirty();
      return {
        ...prev,
        exhibition: {
          ...prev.exhibition,
          auction: {
            ...auc,
            round: auc.round + 1,
            currentBid: nextAmount,
            highestBidder: bidder,
            bids: [
              { bidder, amount: nextAmount, note: notes[Math.floor(Math.random() * notes.length)] },
              ...auc.bids,
            ],
          },
        },
      };
    });
  };

  const handleAcceptAuction = () => {
    setState((prev) => {
      const auc = prev.exhibition.auction;
      if (!auc) return prev;
      sfx('harvest');
      notify(`Chốt đấu giá thành công với ${auc.highestBidder}: +${auc.currentBid} xu!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin + auc.currentBid,
        specimens: prev.specimens.filter((s) => s.id !== auc.specimenId),
        exhibition: { ...prev.exhibition, auction: null },
        stats: {
          ...prev.stats,
          totalCoinEarned: prev.stats.totalCoinEarned + auc.currentBid,
          totalSold: prev.stats.totalSold + 1,
        },
      };
    });
  };

  const handleCancelAuction = () => {
    setState((prev) => {
      const auc = prev.exhibition.auction;
      if (!auc) return prev;
      sfx('click');
      notify('Đã hủy phiên đấu giá và đưa cây về lại bộ sưu tập.');
      markDirty();
      return {
        ...prev,
        specimens: prev.specimens.map((s) => (s.id === auc.specimenId ? { ...s, inAuction: false } : s)),
        exhibition: { ...prev.exhibition, auction: null },
      };
    });
  };

  // --- Legacy Sanctuary & Ecosystem Restoration Actions ---
  const handleArchiveLegacy = (specimenId: string) => {
    setState((prev) => {
      if ((prev.legacyPlants || []).length >= MAX_LEGACY_SLOTS) return prev;
      const spec = prev.specimens.find((s) => s.id === specimenId);
      if (!spec || spec.isLegacy || spec.listed || spec.inAuction) return prev;
      const buffKinds: LegacyPlantEntry['buffKind'][] = ['growth', 'mutation', 'moist', 'resist', 'sell'];
      const buffKind =
        spec.mutation === 'luminous'
          ? 'mutation'
          : spec.mutation === 'crystal'
            ? 'moist'
            : spec.mutation === 'ancient'
              ? 'sell'
              : buffKinds[(prev.legacyPlants?.length || 0) % buffKinds.length];
      const buffValue = 5 + Math.min(10, Math.floor(PLANTS[spec.speciesId].tier * 1.5 + spec.generation));
      const entry: LegacyPlantEntry = {
        id: `leg-${Date.now()}`,
        specimenId: spec.id,
        speciesId: spec.speciesId,
        name: spec.nickname,
        generation: spec.generation,
        mutation: spec.mutation,
        leafHue: spec.leafHue,
        breederName: spec.breederName,
        buffKind,
        buffValue,
        archivedAt: Date.now(),
      };
      sfx('pullMythic');
      notify(`Đã phong ${spec.nickname} làm Cây Di Sản! Toàn vườn nhận +${buffValue}% buff vĩnh viễn.`);
      markDirty();
      return {
        ...prev,
        specimens: prev.specimens.map((s) => (s.id === specimenId ? { ...s, isLegacy: true } : s)),
        legacyPlants: [...(prev.legacyPlants || []), entry],
      };
    });
  };

  const handleCompleteRestoration = (zone: RestorationZoneDef, matchLabel: string) => {
    setState((prev) => {
      if ((prev.restorationDone || []).includes(zone.id)) return prev;
      let next: GameState = {
        ...prev,
        restorationDone: [...(prev.restorationDone || []), zone.id],
      };
      Object.entries(zone.reward).forEach(([k, val]) => {
        next = addResource(next, k as ResourceKey, val || 0);
      });
      sfx('pullMythic');
      notify(`Đã phục hồi thành công ${zone.title} bằng ${matchLabel}! Nhận trọn bộ phần thưởng sinh thái.`);
      markDirty();
      return next;
    });
  };

  // --- Market & Book Stall Actions ---
  const handleBuyBook = (book: CareBookDef) => {
    setState((prev) => {
      if (prev.books[book.id] || prev.coin < book.price) return prev;
      sfx('upgrade');
      notify(`Đã mua "${book.title}". Vào Sổ tay chăm sóc để tra cứu ngay!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - book.price,
        books: { ...prev.books, [book.id]: true },
        stats: { ...prev.stats, totalShopBuys: prev.stats.totalShopBuys + 1 },
      };
    });
  };

  const handleSellCrop = (plantId: string, qty: number) => {
    setState((prev) => {
      const avail = prev.inv[plantId] || 0;
      const take = Math.min(avail, qty);
      if (take <= 0) return prev;
      const hot = getDailyHotCrops(prev.day);
      const unitPrice = getSellPrice(prev, plantId, hot);
      const coinGain = unitPrice * take;
      const tier = TIERS[PLANTS[plantId].tier];

      let bonusTickets = 0;
      for (let i = 0; i < take; i++) {
        if (Math.random() * 100 < tier.sellBonusDrop) bonusTickets++;
      }
      const essenceGain = Math.floor(take * (PLANTS[plantId].tier + 1));

      sfx('coin');
      notify(
        `Bán ${take} ${PLANTS[plantId].n}: +${coinGain} xu, +${take} mỗi nguyên liệu, +${essenceGain} tinh chất${
          bonusTickets > 0 ? `, rớt thêm ${bonusTickets} vé quay!` : '.'
        }`
      );
      markDirty();
      return {
        ...prev,
        coin: prev.coin + coinGain,
        tk: prev.tk + bonusTickets,
        essence: prev.essence + essenceGain,
        inv: { ...prev.inv, [plantId]: avail - take },
        m: {
          co: prev.m.co + take,
          xuong: prev.m.xuong + take,
          chuoi: prev.m.chuoi + take,
        },
        done: { ...prev.done, sellCount: (prev.done.sellCount || 0) + take },
        weekly: { ...prev.weekly, sell: (prev.weekly.sell || 0) + take },
        stats: {
          ...prev.stats,
          totalSold: prev.stats.totalSold + take,
          totalCoinEarned: prev.stats.totalCoinEarned + coinGain,
          totalEssenceEarned: prev.stats.totalEssenceEarned + essenceGain,
        },
      };
    });
  };

  const handleFulfillOrder = (orderId: string) => {
    setState((prev) => {
      const ord = prev.orders.find((o) => o.id === orderId);
      if (!ord || ord.claimed) return prev;
      if (!ord.needs.every((n) => (prev.inv[n.id] || 0) >= n.qty)) return prev;

      let next: GameState = {
        ...prev,
        inv: { ...prev.inv },
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, claimed: true } : o)),
        done: { ...prev.done, sellCount: (prev.done.sellCount || 0) + 1 },
        weekly: { ...prev.weekly, orders: (prev.weekly.orders || 0) + 1 },
        stats: { ...prev.stats, totalOrders: prev.stats.totalOrders + 1 },
      };
      ord.needs.forEach((n) => {
        next.inv[n.id] = (next.inv[n.id] || 0) - n.qty;
      });
      Object.entries(ord.reward).forEach(([k, val]) => {
        next = addResource(next, k as ResourceKey, val || 0);
      });
      sfx('harvest');
      notify(`Đã giao đơn hàng cho ${ord.npc}!`);
      markDirty();
      return next;
    });
  };

  // --- Shop Actions ---
  const handleBuyShopItem = (item: ShopItem) => {
    if (!hasEnoughCost(state, item.cost)) return;
    let next: GameState = {
      ...state,
      stats: { ...state.stats, totalShopBuys: state.stats.totalShopBuys + 1 },
    };
    Object.entries(item.cost).forEach(([k, q]) => {
      next = addResource(next, k as ResourceKey, -(q || 0));
    });

    if (item.mysteryBox) {
      const { nextState, result } = openMysteryBox(next, item.mysteryBox);
      setState(nextState);
      setLastBoxResult(result);
      markDirty();
      sfx(result.tier >= 4 ? 'pullMythic' : 'pullRare');
      notify(`Mở hộp nhận ${PLANTS[result.id].n} (${TIERS[result.tier].name})!`);
      return;
    }

    Object.entries(item.gain).forEach(([k, q]) => {
      next = addResource(next, k as ResourceKey, q || 0);
    });
    setState(next);
    markDirty();
    sfx('coin');
    notify(`Trao đổi thành công: ${item.name}.`);
  };

  // --- Settings & Time Controls ---
  const handleToggleFast = () => {
    setState((prev) => {
      const nextFast = !prev.fast;
      if (!nextFast) {
        const delta = localGameHour() - prev.t;
        return {
          ...prev,
          fast: false,
          last: Date.now(),
          t: prev.t + delta,
          bags: prev.bags.map((b) => ({ ...b, ready: b.ready + delta })),
          plots: prev.plots.map((p) => (p ? { ...p, fed: p.fed + delta } : null)),
        };
      }
      return { ...prev, fast: true, last: Date.now() };
    });
    markDirty();
    notify(!state.fast ? 'Đã bật chế độ thử nhanh (1 phút = 1 ngày).' : 'Đã quay về thời gian thực.');
  };

  const handleSkipHours = (hours: number) => {
    setState((prev) => {
      const { state: next, afkSummary } = advanceTickWithReport(prev, hours);
      if (afkSummary && (afkSummary.autoWatered > 0 || afkSummary.autoHarvested > 0)) {
        setAfkReport(afkSummary);
      }
      return next;
    });
    markDirty();
    sfx('click');
    notify(`Đã tua nhanh +${hours} giờ trong game.`);
  };

  const handleResetGame = () => {
    const fresh = createInitialState();
    setState(fresh);
    setAfkReport(undefined);
    setLastGachaResults([]);
    setLastBoxResult(null);
    setLastBreed(null);
    setView('home');
    markDirty();
    notify('Đã tạo lại khu vườn mới.');
  };

  // --- Weather & Sky Display ---
  const sky = getSkyMode(state.t);
  const weather = getWeatherAt(state.t);
  const weatherLabel = sky === 'night' && weather === 'nang' ? 'Trời quang' : WEATHER_INFO[weather].name;
  const hourNow = Math.floor(((state.t % 24) + 24) % 24);
  const WeatherIcon =
    sky === 'night'
      ? Moon
      : weather === 'mua'
        ? CloudRain
        : weather === 'mua_nhe'
          ? CloudDrizzle
          : weather === 'suong_mu'
            ? CloudFog
            : weather === 'gio_mat'
              ? Wind
              : weather === 'may'
                ? Cloud
                : weather === 'nang_nhe'
                  ? CloudSun
                  : weather === 'gat'
                    ? Flame
                    : Sun;

  const topNavItems: Array<{ view: ViewKey; label: string }> = [
    { view: 'home', label: 'Trang chủ' },
    { view: 'garden', label: 'Khu vườn' },
    { view: 'gacha', label: 'Quay thẻ' },
    { view: 'book', label: 'Sổ cây' },
    { view: 'market', label: 'Chợ quê' },
  ];

  const secondaryNavItems: Array<{ view: ViewKey; label: string; icon: React.ReactNode }> = [
    { view: 'gene', label: 'Lai giống', icon: <Dna className="w-4 h-4" /> },
    { view: 'mix', label: 'Ủ phân', icon: <FlaskConical className="w-4 h-4" /> },
    { view: 'task', label: 'Nhiệm vụ', icon: <ClipboardCheck className="w-4 h-4" /> },
    { view: 'seed_market', label: 'Chợ F1', icon: <ShoppingBag className="w-4 h-4" /> },
    { view: 'exhibition', label: 'Hội chợ', icon: <Trophy className="w-4 h-4" /> },
    { view: 'sanctuary', label: 'Bảo tồn', icon: <ShieldCheck className="w-4 h-4" /> },
    { view: 'battle', label: 'Chinh chiến', icon: <Swords className="w-4 h-4" /> },
    { view: 'research', label: 'Nghiên cứu', icon: <Microscope className="w-4 h-4" /> },
    { view: 'guide', label: 'Sách chăm', icon: <Award className="w-4 h-4" /> },
    { view: 'puzzle', label: 'Giải đố', icon: <Puzzle className="w-4 h-4" /> },
    { view: 'help', label: 'Cài đặt', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  const mobileNavItems: Array<{ view: ViewKey; label: string; icon: React.ReactNode }> = [
    { view: 'home', label: 'Trang chủ', icon: <Home className="w-5 h-5" /> },
    { view: 'garden', label: 'Vườn', icon: <Sprout className="w-5 h-5" /> },
    { view: 'gacha', label: 'Quay', icon: <Sparkles className="w-5 h-5" /> },
    { view: 'book', label: 'Sổ cây', icon: <BookOpen className="w-5 h-5" /> },
    { view: 'market', label: 'Chợ', icon: <ShoppingBasket className="w-5 h-5" /> },
  ];

  const isActiveNav = (target: ViewKey) =>
    view === target || (target === 'garden' && (view === 'plant' || view === 'seeds'));

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar: strict 3-zone contract on desktop */}
      <header className="sticky top-0 z-30 bg-[var(--paper)]/95 backdrop-blur-sm border-b border-[var(--line)]">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-8">
          <button
            onClick={() => navigate('home')}
            className="font-display font-extrabold text-2xl tracking-tight text-[var(--green)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vườn Mầm
          </button>

          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {topNavItems.map((item) => (
              <button
                key={item.view}
                onClick={() => navigate(item.view)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                  isActiveNav(item.view)
                    ? 'text-[var(--ink)] border-[var(--green)]'
                    : 'text-[var(--mut)] border-transparent hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => navigate('shop')}
            className="btn-tactile px-4 py-1.5 rounded-xl bg-[var(--green)] text-white text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cửa hàng
          </button>
        </div>
      </header>

      {/* Clean Unboxed Resource Bar + Personal Account Trigger */}
      <div className="bg-[var(--paper-alt)]/75 border-b border-[var(--line)]">
        <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs sm:text-sm font-semibold tabular-nums">
          <div className="flex items-center gap-1.5 text-[var(--ink)]">
            <WeatherIcon className="w-4 h-4 text-[var(--wood)] shrink-0" />
            <span>{hourNow}:00</span>
            <span className="text-[var(--mut)] font-normal">·</span>
            <span>{weatherLabel}</span>
            {state.afk.enabled && (
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">· AFK</span>
            )}
            {state.fast && (
              <span className="text-amber-700 dark:text-amber-400 font-semibold">· Nhanh</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[var(--ink)]">
            <span className="inline-flex items-center gap-1" title="Giọt nước">
              <DropIcon className="w-4 h-4" />
              {state.water}
            </span>
            <span className="inline-flex items-center gap-1" title="Xu">
              <CoinIcon className="w-4 h-4" />
              {state.coin}
            </span>
            <span className="inline-flex items-center gap-1" title="Vé quay">
              <TicketIcon className="w-4 h-4" />
              {state.tk}
            </span>
            <span className="inline-flex items-center gap-1" title="Tinh chất cây">
              <EssenceIcon className="w-4 h-4" />
              {state.essence}
            </span>
            <span className="hidden lg:inline-flex items-center gap-2.5 pl-3 border-l border-[var(--line)] text-[var(--mut)]">
              <span className="inline-flex items-center gap-1" title="Cỏ vụn (N)">
                <GrassIcon className="w-4 h-4" />
                {state.m.co}
              </span>
              <span className="inline-flex items-center gap-1" title="Bột xương (P)">
                <BoneIcon className="w-4 h-4" />
                {state.m.xuong}
              </span>
              <span className="inline-flex items-center gap-1" title="Vỏ chuối (K)">
                <BananaIcon className="w-4 h-4" />
                {state.m.chuoi}
              </span>
            </span>
            <button
              onClick={() => setAccountOpen(true)}
              className="inline-flex items-center gap-1.5 pl-3 border-l border-[var(--line)] text-[var(--ink)] hover:text-[var(--green)] transition-colors cursor-pointer"
              title="Tài khoản cá nhân"
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="max-w-[96px] truncate">
                {activeIdentity ? activeIdentity.displayName.split(' ')[0] || 'Đã lưu' : 'Đăng nhập'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Secondary Area Ribbon (non-sticky, single-line desktop/tablet polish) */}
      <div className="hidden md:block bg-[var(--paper)]/60 border-b border-[var(--line)]/70">
        <div className="max-w-6xl mx-auto px-4 py-1.5 flex items-center gap-1 overflow-x-auto">
          {secondaryNavItems.map((item) => {
            const active = view === item.view;
            return (
              <button
                key={item.view}
                onClick={() => navigate(item.view)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--green)] text-white'
                    : 'text-[var(--mut)] hover:text-[var(--ink)] hover:bg-[var(--paper-alt)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-5 pb-24 md:pb-12 space-y-4">
        {/* Live Toast Status Message */}
        <div className="min-h-[30px] flex items-center justify-center" role="status" aria-live="polite">
          {toast && (
            <div className="toast-in px-4 py-1.5 rounded-xl bg-[var(--ink)] text-[var(--paper)] text-xs sm:text-sm font-semibold shadow-md text-center">
              {toast}
            </div>
          )}
        </div>

        {/* Dismissible AFK Summary Banner */}
        {afkReport && (afkReport.autoWatered > 0 || afkReport.autoHarvested > 0) && (
          <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[var(--ink)]">
            <span>
              <strong>Báo cáo treo máy AFK ({afkReport.hoursElapsed.toFixed(1)}h):</strong> tự tưới{' '}
              <strong>{afkReport.autoWatered}</strong> lần, thu hoạch{' '}
              <strong>{afkReport.autoHarvested}</strong> luống đất (+{afkReport.ticketsEarned} vé quay).
            </span>
            <button
              onClick={() => setAfkReport(undefined)}
              className="text-xs font-bold text-[var(--green)] hover:underline cursor-pointer"
            >
              Đã xem
            </button>
          </div>
        )}

        <Suspense
          fallback={
            <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-8 text-center text-sm text-[var(--mut)]">
              Đang tải màn hình...
            </div>
          }
        >
        {view === 'home' && (
          <HomeView
            state={state}
            onNavigate={navigate}
            onClaimCheckin={handleClaimCheckin}
          />
        )}

        {view === 'garden' && (
          <GardenView
            state={state}
            onSelectPlot={(idx) => {
              setSelectedPlot(idx);
              navigate('plant');
            }}
            onPickSeed={(idx) => {
              setSelectedPlot(idx);
              navigate('seeds');
            }}
            onWaterAll={handleWaterAll}
            onHarvestAll={handleHarvestAll}
            onUnlockPlot={handleUnlockPlot}
            onUpdateAfk={handleUpdateAfk}
            onCureThreat={handleCureThreat}
            onCureAllThreats={handleCureAllThreats}
            onQuickSowCompatible={handleQuickSowCompatible}
            onAdoptHelper={handleAdoptHelper}
            onUpgradeHabitat={handleBuildOrUpgradeHabitat}
            onSelectRegion={handleSelectRegion}
            onUnlockRegion={handleUnlockRegion}
            onClaimRegionMission={handleClaimRegionMission}
            onNavigate={navigate}
          />
        )}

        {view === 'seeds' && (
          <SeedPickerView
            state={state}
            plotIndex={selectedPlot}
            onSow={handleSow}
            onBack={() => navigate('garden')}
          />
        )}

        {view === 'plant' && (
          <PlantCareView
            state={state}
            plotIndex={selectedPlot}
            onBack={() => navigate('garden')}
            onWater={handleWaterPlot}
            onHarvest={handleHarvestPlot}
            onPull={handlePullPlot}
            onFeedBag={handleFeedBag}
            onFeedUniversal={handleFeedUniversal}
            onUseBoost={handleUseBoost}
            onUseFertilizer={handleUseFertilizer}
            onCureThreat={handleCureThreat}
            onSwitchSoil={handleSwitchSoilType}
            onGoMix={() => navigate('mix')}
          />
        )}

        {view === 'task' && (
          <TasksView
            state={state}
            onClaimCheckin={handleClaimCheckin}
            onAnswerQuiz={handleAnswerQuiz}
            onCompleteBugs={handleCompleteBugs}
            onCompleteWeeds={handleCompleteWeeds}
            onDrawWell={handleDrawWell}
            onClaimMilestone={handleClaimMilestone}
            onClaimWeekly={handleClaimWeekly}
            onClaimAchievement={handleClaimAchievement}
          />
        )}

        {view === 'puzzle' && (
          <PuzzlesView
            state={state}
            onWinMemory={handleWinMemory}
            onAnswerRiddle={handleAnswerRiddle}
            onAnswerNpk={handleAnswerNpk}
          />
        )}

        {view === 'mix' && (
          <MixView
            state={state}
            onCompost={handleCompost}
            onCraftFertilizer={handleCraftFertilizer}
            onSpeedUpBag={handleSpeedUpBag}
            onDiscardBag={handleDiscardBag}
          />
        )}

        {view === 'gacha' && (
          <GachaView
            state={state}
            lastResults={lastGachaResults}
            onRoll={handleRollGacha}
            onCraftShards={handleCraftShards}
            onNavigate={navigate}
          />
        )}

        {view === 'book' && (
          <BookView
            state={state}
            onUpgradeTrait={handleUpgradeTrait}
            onUpgradeLevel={handleUpgradePlantLevel}
            onUpgradeSkill={handleUpgradeSkill}
            onRecycleDup={handleRecycleDup}
            onQuickSow={handleQuickSowFromBook}
            onCraftShards={handleCraftShards}
            onBreakthrough={handleBreakthrough}
            onEvolution={handleEvolution}
          />
        )}

        {view === 'gene' && (
          <GeneLabView
            state={state}
            breederName={activeIdentity?.displayName || 'Nhà làm vườn'}
            lastBreed={lastBreed}
            onBreed={handleCrossbreed}
            onExtractGene={handleExtractGene}
            onGraftGene={handleGraftGene}
            onSaveBreedingLine={handleSaveBreedingLine}
            onAddSeedBank={handleAddSeedBank}
            onRemoveSeedBank={handleRemoveSeedBank}
            onRecordSimulation={handleRecordGeneticSimulation}
            onClaimConservation={handleClaimConservationMission}
            onNavigate={navigate}
          />
        )}

        {view === 'seed_market' && (
          <SeedMarketView
            state={state}
            breederName={activeIdentity?.displayName || 'Nhà làm vườn'}
            onBuyNpcOffer={handleBuyNpcSeedOffer}
            onListSpecimen={handleListSpecimen}
            onClaimListing={handleClaimListing}
            onCancelListing={handleCancelListing}
            onQuickSellSpecimen={handleQuickSellSpecimen}
            onNavigate={navigate}
          />
        )}

        {view === 'exhibition' && (
          <ExhibitionView
            state={state}
            onEnterExhibition={handleEnterExhibition}
            onStartAuction={handleStartAuction}
            onNextBid={handleNextBid}
            onAcceptAuction={handleAcceptAuction}
            onCancelAuction={handleCancelAuction}
            onNavigate={navigate}
          />
        )}

        {view === 'sanctuary' && (
          <SanctuaryView
            state={state}
            onArchiveLegacy={handleArchiveLegacy}
            onCompleteRestoration={handleCompleteRestoration}
            onNavigate={navigate}
          />
        )}

        {view === 'battle' && (
          <BattlePrepView
            state={state}
            onToggleDeck={handleToggleBattleDeck}
            onUpgradeSkill={handleUpgradeSkill}
            onClaimBattleRewards={handleClaimBattleRewards}
            onNavigate={navigate}
          />
        )}

        {view === 'research' && (
          <ResearchCenterView
            state={state}
            onDiscoverArticle={handleDiscoverResearchArticle}
            onSaveExperiment={handleSaveResearchExperiment}
            onMarkSpecies={handleMarkSpeciesResearch}
          />
        )}

        {view === 'guide' && (
          <CareGuideView
            state={state}
            onNavigate={navigate}
          />
        )}

        {view === 'market' && (
          <MarketView
            state={state}
            onSell={handleSellCrop}
            onFulfillOrder={handleFulfillOrder}
            onBuyBook={handleBuyBook}
            onNavigate={navigate}
          />
        )}

        {view === 'shop' && (
          <ShopView
            state={state}
            lastBoxResult={lastBoxResult}
            onBuy={handleBuyShopItem}
            onClearBoxResult={() => setLastBoxResult(null)}
          />
        )}

        {view === 'help' && (
          <HelpView
            state={state}
            user={activeIdentity}
            activeView={view}
            onToggleFast={handleToggleFast}
            onSkipHours={handleSkipHours}
            onToggleTheme={() => {
              setState((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }));
              markDirty();
            }}
            onToggleSound={() => {
              setState((prev) => ({ ...prev, sound: !prev.sound }));
              markDirty();
            }}
            onResetGame={handleResetGame}
          />
        )}
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Menu dưới"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--wood)] border-t-4 border-[var(--wood-dark)] px-1.5 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))] flex items-center justify-around gap-1"
      >
        {mobileNavItems.map((item) => {
          const active = isActiveNav(item.view);
          return (
            <button
              key={item.view}
              onClick={() => navigate(item.view)}
              className={`flex-1 min-w-0 py-1 px-0.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                active ? 'bg-[var(--paper)] text-[var(--ink)]' : 'text-amber-50/90'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMoreMenuOpen((v) => !v)}
          className={`flex-1 min-w-0 py-1 px-0.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
            moreMenuOpen || secondaryNavItems.some((s) => s.view === view) || view === 'shop'
              ? 'bg-[var(--paper)] text-[var(--ink)]'
              : 'text-amber-50/90'
          }`}
          aria-label="Mở thêm khu vực"
        >
          <Grid2x2 className="w-5 h-5" />
          <span className="truncate max-w-full">Thêm</span>
        </button>
      </nav>

      {/* Mobile Secondary Areas Drawer */}
      {moreMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/45 flex items-end"
          onClick={() => setMoreMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-[var(--paper)] border-t-4 border-[var(--wood)] p-4 pb-[calc(18px+env(safe-area-inset-bottom,0px))] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[var(--ink)]">Các khu vực khác</h3>
              <button
                onClick={() => setMoreMenuOpen(false)}
                className="p-1.5 rounded-lg bg-[var(--paper-alt)] text-[var(--mut)] cursor-pointer"
                aria-label="Đóng menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => navigate('shop')}
                className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer ${
                  view === 'shop'
                    ? 'bg-[var(--green)] text-white border-[var(--green)]'
                    : 'bg-[var(--paper-alt)] text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Cửa hàng</span>
              </button>
              {secondaryNavItems.map((item) => (
                <button
                  key={item.view}
                  onClick={() => navigate(item.view)}
                  className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer ${
                    view === item.view
                      ? 'bg-[var(--green)] text-white border-[var(--green)]'
                      : 'bg-[var(--paper-alt)] text-[var(--ink)] border-[var(--line)]'
                  }`}
                >
                  {item.icon}
                  <span className="truncate max-w-full">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Personal Account Modal (loaded only when opened) */}
      {accountOpen && (
        <Suspense fallback={null}>
          <AccountModal
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            user={activeIdentity}
            authBusy={authBusy}
            authError={authError}
            syncStatus={syncStatus}
            cloudSyncAvailable={localCloudEnabled}
            cloudIssue={localStorageIssue}
            state={state}
            activeView={view}
            onLocalAuth={handleLocalAuth}
            onSignInGoogle={handleSignIn}
            onSignOut={handleSignOut}
            onUploadCloud={handleUploadCloud}
            onDownloadCloud={handleDownloadCloud}
            onImportState={handleImportState}
          />
        </Suspense>
      )}
      {conflict && (
        <SyncConflictModal
          local={state}
          cloud={conflict.cloud}
          cloudUpdatedAt={conflict.updatedAt}
          onKeepLocal={() => resolveConflict(false)}
          onUseCloud={() => resolveConflict(true)}
        />
      )}
    </div>
  );
}
