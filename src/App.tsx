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
  BookOpen,
  Cloud,
  CloudRain,
  Flame,
  Home,
  Moon,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Store,
  Sun,
  User,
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
const HelpView = lazy(() => import('./components/HelpView').then((m) => ({ default: m.HelpView })));
const MarketView = lazy(() => import('./components/MarketView').then((m) => ({ default: m.MarketView })));
const MixView = lazy(() => import('./components/MixView').then((m) => ({ default: m.MixView })));
const PuzzlesView = lazy(() => import('./components/PuzzlesView').then((m) => ({ default: m.PuzzlesView })));
const ShopView = lazy(() => import('./components/ShopView').then((m) => ({ default: m.ShopView })));
const TasksView = lazy(() => import('./components/TasksView').then((m) => ({ default: m.TasksView })));
import { auth, googleProvider, testFirestoreConnection } from './firebase';
import { getAchievementReward, getAchievementTarget } from './game/achievements';
import { playSound } from './game/audio';
import { loadCloudSave, saveCloudSave, syncUserProfile } from './game/cloudSync';
import {
  HELPERS,
  MATERIAL_KEYS,
  MAX_PLOTS,
  PLANTS,
  PLOT_UNLOCK_COSTS,
  THREATS,
  TIERS,
  TRAITS,
  WEATHER_INFO,
} from './game/data';
import {
  addResource,
  advanceTickWithReport,
  createInitialState,
  getBonusTicketChance,
  getDailyHotCrops,
  getExtraYieldChance,
  getFertilizerBonusMult,
  getGoldenHarvestChance,
  getMoistureEfficiency,
  getSellPrice,
  getSkyMode,
  getTraitLevels,
  getUpgradeCost,
  getWeatherAt,
  hasEnoughCost,
  hydrateState,
  loadState,
  localGameHour,
  openMysteryBox,
  performCrossbreed,
  performGachaRolls,
  saveState,
} from './game/engine';
import type {
  AchievementDef,
  AfkState,
  AfkSummary,
  AuthIdentity,
  CareBookDef,
  GameState,
  HelperKey,
  MaterialKey,
  PullResult,
  ResourceKey,
  ShopItem,
  TraitLevels,
  ViewKey,
  WeeklyQuestDef,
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
  } | null>(null);

  // Account & Cloud Sync state (Firebase Google + Local Username/PIN backed by Supabase or browser)
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [localIdentity, setLocalIdentity] = useState<AuthIdentity | null>(null);
  const [localCloudEnabled, setLocalCloudEnabled] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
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

  const markDirty = useCallback(() => {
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

  const syncLocalFromCloud = useCallback(
    async (token: string, mode: 'loadOrInit' | 'forceDownload' | 'forceUpload') => {
      try {
        if (mode === 'forceUpload') {
          const cur = latestStateRef.current;
          const resp = await fetch('/api/garden/save', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              saveData: cur,
              ownedCount: Object.keys(cur.lv).length,
              coin: cur.coin,
            }),
          });
          if (!resp.ok) throw new Error('upload_failed');
          setSyncStatus(
            `Đã lưu lên Supabase lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
          );
          return true;
        }

        const resp = await fetch('/api/garden/save', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!resp.ok) throw new Error('download_failed');
        const data = (await resp.json()) as {
          save?: { saveData?: Record<string, unknown> } | null;
        };
        if (data.save?.saveData) {
          const { state: synced, afkSummary } = advanceTickWithReport(
            hydrateState(data.save.saveData)
          );
          setState(synced);
          if (afkSummary) setAfkReport(afkSummary);
          setSyncStatus(
            `Đã tải từ Supabase lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
          );
          return true;
        }
        if (mode === 'loadOrInit') {
          return await syncLocalFromCloud(token, 'forceUpload');
        }
        setSyncStatus('Chưa có bản lưu trên Supabase');
        return false;
      } catch {
        setSyncStatus('Lỗi đồng bộ Supabase (đã lưu trên máy)');
        return false;
      }
    },
    []
  );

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
            user?: { uid: string; displayName: string; email: string } | null;
          } | null
        ) => {
          if (cancelled || !data) return;
          const isCloud = data.storageMode === 'supabase';
          setLocalCloudEnabled(isCloud);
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
            void syncLocalFromCloud(token, 'loadOrInit');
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
        const cloudRaw = await loadCloudSave(nextUser.uid);
        if (cloudRaw) {
          const { state: synced, afkSummary } = advanceTickWithReport(hydrateState(cloudRaw));
          setState(synced);
          if (afkSummary) setAfkReport(afkSummary);
          setSyncStatus('Đã tải dữ liệu từ đám mây');
          notify('Đã đồng bộ khu vườn từ tài khoản Google của bạn.');
        } else {
          await saveCloudSave(nextUser.uid, latestStateRef.current);
          setSyncStatus('Đã tạo bản lưu đám mây mới');
          notify('Đã liên kết tài khoản và lưu khu vườn hiện tại lên đám mây.');
        }
      } catch {
        setSyncStatus('Không thể đồng bộ lúc này');
        notify('Không thể đồng bộ đám mây. Dữ liệu vẫn được lưu an toàn trên máy.');
      }
    });
    return () => unsub();
  }, [notify]);

  // Debounced cloud auto-save strictly on user actions (not idle ticks)
  useEffect(() => {
    if (dirtyRev === 0) return;
    if (localIdentity && localCloudEnabled) {
      const timer = window.setTimeout(async () => {
        const token = await localIdentity.getAuthToken();
        await syncLocalFromCloud(token, 'forceUpload');
      }, 3000);
      return () => window.clearTimeout(timer);
    }
    if (!authReady || !user) return;
    const timer = window.setTimeout(async () => {
      try {
        setSyncStatus('Đang lưu đám mây...');
        await saveCloudSave(user.uid, latestStateRef.current);
        setSyncStatus(`Đã lưu lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
      } catch {
        setSyncStatus('Lỗi lưu đám mây (đã lưu trên máy)');
      }
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [authReady, user, localIdentity, localCloudEnabled, dirtyRev, syncLocalFromCloud]);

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
      if (data.accountToken) {
        saveLocalAccountToken(data.user.displayName, data.accountToken);
      }
      const isCloud = data.storageMode === 'supabase';
      setLocalCloudEnabled(isCloud);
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
        await syncLocalFromCloud(token, 'loadOrInit');
        sfx('match');
        notify(`Xin chào ${data.user.displayName}! Đã đồng bộ tài khoản & khu vườn từ Supabase.`);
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
      setAuthError('');
      setAccountOpen(false);
      notify('Đã đăng xuất tài khoản. Dữ liệu vẫn được giữ an toàn trên máy.');
    } catch {
      notify('Không thể đăng xuất lúc này.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUploadCloud = async () => {
    if (localIdentity && localCloudEnabled) {
      setAuthBusy(true);
      setSyncStatus('Đang lưu lên Supabase...');
      const token = await localIdentity.getAuthToken();
      const ok = await syncLocalFromCloud(token, 'forceUpload');
      notify(ok ? 'Đã sao lưu khu vườn lên Supabase.' : 'Không thể lưu lên Supabase lúc này.');
      setAuthBusy(false);
      return;
    }
    if (!user) return;
    setAuthBusy(true);
    setSyncStatus('Đang tải lên đám mây...');
    try {
      await saveCloudSave(user.uid, latestStateRef.current);
      setSyncStatus(`Đã tải lên lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
      notify('Đã sao lưu khu vườn lên đám mây.');
    } catch {
      setSyncStatus('Tải lên thất bại');
      notify('Không thể sao lưu lên đám mây lúc này.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDownloadCloud = async () => {
    if (localIdentity && localCloudEnabled) {
      setAuthBusy(true);
      setSyncStatus('Đang tải từ Supabase...');
      const token = await localIdentity.getAuthToken();
      const ok = await syncLocalFromCloud(token, 'forceDownload');
      notify(ok ? 'Đã tải bản lưu khu vườn mới nhất từ Supabase.' : 'Chưa tìm thấy bản lưu nào trên Supabase.');
      setAuthBusy(false);
      return;
    }
    if (!user) return;
    setAuthBusy(true);
    setSyncStatus('Đang tải từ đám mây...');
    try {
      const cloudRaw = await loadCloudSave(user.uid);
      if (!cloudRaw) {
        setSyncStatus('Chưa có bản lưu trên đám mây');
        notify('Chưa tìm thấy bản lưu nào trên đám mây.');
      } else {
        const { state: synced } = advanceTickWithReport(hydrateState(cloudRaw));
        setState(synced);
        setSyncStatus(`Đã khôi phục lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
        notify('Đã tải bản lưu khu vườn mới nhất từ đám mây.');
      }
    } catch {
      setSyncStatus('Tải xuống thất bại');
      notify('Không thể tải dữ liệu từ đám mây lúc này.');
    } finally {
      setAuthBusy(false);
    }
  };

  // --- Daily, Weekly & Achievement Actions ---
  const handleClaimCheckin = () => {
    setState((prev) => {
      if (prev.lastCheckinDay === prev.day) return prev;
      const streak = prev.lastCheckinDay === prev.day - 1 ? prev.streak + 1 : 1;
      const bonusTk = streak % 7 === 0 ? 3 : 1;
      const coinGain = 20 + Math.min(streak, 7) * 5;
      sfx('coin');
      notify(`Điểm danh ngày ${streak}: nhận ${bonusTk} vé quay, ${coinGain} xu và 4 giọt nước.`);
      markDirty();
      return {
        ...prev,
        streak,
        lastCheckinDay: prev.day,
        tk: prev.tk + bonusTk,
        coin: prev.coin + coinGain,
        water: prev.water + 4,
        done: { ...prev.done, checkin: true },
        stats: {
          ...prev.stats,
          totalCheckins: prev.stats.totalCheckins + 1,
          totalCoinEarned: prev.stats.totalCoinEarned + coinGain,
          maxStreak: Math.max(prev.stats.maxStreak, streak),
        },
      };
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

  const handleClaimMilestone = (key: 'harvest' | 'roll' | 'sell' | 'mix') => {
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

  const handleSow = (plantId: string) => {
    setState((prev) => {
      const plots = [...prev.plots];
      plots[selectedPlot] = {
        id: plantId,
        growth: 0,
        health: 5,
        moist: 55,
        fed: prev.t - 24,
      };
      sfx('click');
      notify(`Đã gieo ${PLANTS[plantId].n} vào ô #${selectedPlot + 1}.`);
      markDirty();
      return { ...prev, plots };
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
      plots[emptyIdx] = {
        id: plantId,
        growth: 0,
        health: 5,
        moist: 55,
        fed: prev.t - 24,
      };
      return { ...prev, plots };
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
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? { ...item, moist: Math.min(100, item.moist + moistGain) }
          : item
      );
      sfx('water');
      markDirty();
      return {
        ...prev,
        water: prev.water - 1,
        plots,
        weekly: { ...prev.weekly, water: (prev.weekly.water || 0) + 1 },
        stats: { ...prev.stats, totalWater: prev.stats.totalWater + 1 },
      };
    });
  };

  const handleWaterAll = () => {
    setState((prev) => {
      let water = prev.water;
      let wateredCount = 0;
      const plots = prev.plots.map((p) => {
        if (!p || water <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days || p.moist >= 80) {
          return p;
        }
        water--;
        wateredCount++;
        const moistGain = Math.round(30 * getMoistureEfficiency(prev, p.id));
        return { ...p, moist: Math.min(100, p.moist + moistGain) };
      });
      if (wateredCount === 0) return prev;
      sfx('water');
      notify(`Đã tưới ${wateredCount} luống đất.`);
      markDirty();
      return {
        ...prev,
        water,
        plots,
        weekly: { ...prev.weekly, water: (prev.weekly.water || 0) + wateredCount },
        stats: { ...prev.stats, totalWater: prev.stats.totalWater + wateredCount },
      };
    });
  };

  const harvestSingle = (prev: GameState, idx: number): { next: GameState; msg: string } => {
    const p = prev.plots[idx];
    if (!p || p.health <= 0 || p.growth < PLANTS[p.id].days) return { next: prev, msg: '' };
    const extraChance = getExtraYieldChance(prev, p.id);
    let qty = p.health > 3 ? 2 : 1;
    if (Math.random() * 100 < extraChance) qty += 1;

    const bonusTicket = Math.random() * 100 < getBonusTicketChance(prev, p.id) ? 1 : 0;
    const totalTk = 1 + bonusTicket;

    const isGolden = Math.random() * 100 < getGoldenHarvestChance(prev, p.id);
    const goldCoin = isGolden ? Math.round(TIERS[PLANTS[p.id].tier].basePrice * 0.6) : 0;
    const goldEss = isGolden ? 6 + PLANTS[p.id].tier * 3 : 0;

    const plots = [...prev.plots];
    plots[idx] = null;

    const next: GameState = {
      ...prev,
      plots,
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
      },
    };
    const goldMsg = isGolden ? ` Thu hoạch vàng (+${goldCoin} xu, +${goldEss} tinh chất)!` : '';
    const msg = `Thu hoạch ${qty} ${PLANTS[p.id].n}, tặng ${totalTk} vé quay.${goldMsg}`;
    return { next, msg };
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
      for (let i = 0; i < cur.plots.length; i++) {
        const p = cur.plots[i];
        if (p && p.health > 0 && p.growth >= PLANTS[p.id].days) {
          cur = harvestSingle(cur, i).next;
          totalPlants++;
        }
      }
      if (totalPlants === 0) return prev;
      sfx('harvest');
      notify(`Đã thu hoạch ${totalPlants} luống đất. Mang ra Chợ quê bán nhé!`);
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
      sfx(isPerfect ? 'upgrade' : 'click');
      notify(
        isPerfect
          ? `Đúng công thức NPK! ${PLANTS[p.id].n} lớn vọt +${boostDays} ngày.`
          : `Phân chưa hợp lắm, cây chỉ tăng nhẹ +${boostDays} ngày.`
      );
      markDirty();
      return {
        ...prev,
        bags,
        plots,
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
      sfx('upgrade');
      notify(`Bón phân vạn năng! ${PLANTS[p.id].n} lớn nhanh +${boostDays} ngày.`);
      markDirty();
      return {
        ...prev,
        universal: prev.universal - 1,
        plots,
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
      if (prev.plots.length >= MAX_PLOTS) return prev;
      const cost = PLOT_UNLOCK_COSTS[prev.plots.length];
      if (prev.coin < cost) return prev;
      sfx('coin');
      notify(`Đã mở thêm ô đất #${prev.plots.length + 1}!`);
      markDirty();
      return {
        ...prev,
        coin: prev.coin - cost,
        plots: [...prev.plots, null],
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

    const newCount = results.filter((r) => r.isNew).length;
    notify(
      newCount > 0
        ? `Quay ${count} thẻ hoàn tất: mở khóa ${newCount} giống cây mới!`
        : `Quay ${count} thẻ hoàn tất: nhận thẻ trùng để nâng cấp gen.`
    );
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

  // --- Crossbreeding Action ---
  const handleCrossbreed = (parentA: string, parentB: string) => {
    if (parentA === parentB || state.coin < 35 || state.water < 2) return;
    const outcome = performCrossbreed(state, parentA, parentB);
    setState(outcome.nextState);
    setLastBreed({
      resultId: outcome.resultId,
      isNew: outcome.isNew,
      isRecipe: outcome.isRecipe,
      bonusTraitUp: outcome.bonusTraitUp,
    });
    markDirty();
    sfx(outcome.isRecipe ? 'pullMythic' : 'breed');
    notify(
      outcome.isRecipe
        ? `Lai tạo thành công giống đặc biệt: ${PLANTS[outcome.resultId].n}!`
        : `Lai giống ra ${PLANTS[outcome.resultId].n} (${outcome.isNew ? 'Thẻ mới!' : 'Thẻ trùng +1'}).`
    );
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
        : weather === 'may'
          ? Cloud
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

  const mobileNavItems: Array<{ view: ViewKey; label: string; icon: React.ReactNode }> = [
    { view: 'home', label: 'Trang chủ', icon: <Home className="w-5 h-5" /> },
    { view: 'garden', label: 'Vườn', icon: <Sprout className="w-5 h-5" /> },
    { view: 'gacha', label: 'Quay thẻ', icon: <Sparkles className="w-5 h-5" /> },
    { view: 'book', label: 'Sổ cây', icon: <BookOpen className="w-5 h-5" /> },
    { view: 'market', label: 'Chợ', icon: <ShoppingBasket className="w-5 h-5" /> },
    { view: 'shop', label: 'Cửa hàng', icon: <Store className="w-5 h-5" /> },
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
            onAdoptHelper={handleAdoptHelper}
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
            onCureThreat={handleCureThreat}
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
            onSpeedUpBag={handleSpeedUpBag}
            onDiscardBag={handleDiscardBag}
          />
        )}

        {view === 'gacha' && (
          <GachaView
            state={state}
            lastResults={lastGachaResults}
            onRoll={handleRollGacha}
            onNavigate={navigate}
          />
        )}

        {view === 'book' && (
          <BookView
            state={state}
            onUpgradeTrait={handleUpgradeTrait}
            onRecycleDup={handleRecycleDup}
            onQuickSow={handleQuickSowFromBook}
          />
        )}

        {view === 'gene' && (
          <GeneLabView
            state={state}
            lastBreed={lastBreed}
            onBreed={handleCrossbreed}
            onNavigate={navigate}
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
      </nav>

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
    </div>
  );
}
