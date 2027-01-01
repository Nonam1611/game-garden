import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { GameState } from './types';

export interface CloudSavePayload {
  ownerId: string;
  version: number;
  saveData: Record<string, unknown>;
  ownedCount: number;
  coin: number;
  updatedAt: unknown;
}

/** Ensure private profile doc exists for signed-in user */
export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}/private/info`;
  const ref = doc(db, 'users', user.uid, 'private', 'info');
  const displayName = (user.displayName || 'Người làm vườn').slice(0, 80);
  const email = (user.email || '').slice(0, 160);
  if (!email) return;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (data.displayName !== displayName || data.email !== email) {
        await setDoc(
          ref,
          {
            ownerId: user.uid,
            displayName,
            email,
            createdAt: data.createdAt,
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/** Load user's saved garden from Firestore */
export async function loadCloudSave(uid: string): Promise<Partial<GameState> | null> {
  const path = `users/${uid}/saves/main`;
  const ref = doc(db, 'users', uid, 'saves', 'main');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as CloudSavePayload;
    if (data && data.saveData && typeof data.saveData === 'object') {
      return data.saveData as Partial<GameState>;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/** Strip transient/large history fields so Firestore document stays compact */
function buildCompactSave(state: GameState): Record<string, unknown> {
  return {
    version: state.version,
    t: state.t,
    last: state.last,
    fast: state.fast,
    water: state.water,
    coin: state.coin,
    tk: state.tk,
    essence: state.essence,
    universal: state.universal,
    boost: state.boost,
    m: state.m,
    bags: state.bags.slice(0, 20),
    plots: state.plots,
    done: state.done,
    weekly: state.weekly,
    week: state.week,
    stats: state.stats,
    achClaimed: state.achClaimed,
    books: state.books,
    helpers: state.helpers,
    autoWaterActive: state.autoWaterActive,
    afk: state.afk,
    day: state.day,
    streak: state.streak,
    lastCheckinDay: state.lastCheckinDay,
    got: state.got,
    lv: state.lv,
    dup: state.dup,
    inv: state.inv,
    pityRare: state.pityRare,
    pityEpic: state.pityEpic,
    pityLeg: state.pityLeg,
    totalPulls: state.totalPulls,
    pullHistory: state.pullHistory.slice(0, 15),
    orders: state.orders,
    ordersDay: state.ordersDay,
    discoveredRecipes: state.discoveredRecipes,
    breedHistory: state.breedHistory.slice(0, 10),
    puzzleStreak: state.puzzleStreak,
    sound: state.sound,
    theme: state.theme,
    mutationItems: state.mutationItems,
    specimens: (state.specimens || []).slice(0, 30),
    geneExtracts: (state.geneExtracts || []).slice(0, 24),
    seedListings: (state.seedListings || []).slice(0, 12),
    legacyPlants: (state.legacyPlants || []).slice(0, 12),
    restorationDone: state.restorationDone || [],
    shards: state.shards || {},
    breakthrough: state.breakthrough || {},
    evolution: state.evolution || {},
    specialTraits: state.specialTraits || {},
    specialMats: state.specialMats,
    fertilizers: state.fertilizers,
    plantLv: state.plantLv || {},
    battleDeck: (state.battleDeck || []).slice(0, 3),
    skillMats: state.skillMats,
    skillLv: state.skillLv || {},
    exhibition: {
      day: state.exhibition.day,
      themeId: state.exhibition.themeId,
      enteredToday: state.exhibition.enteredToday,
      lastEntries: [],
      lastRank: state.exhibition.lastRank,
      trophies: state.exhibition.trophies,
      auction: null,
    },
  };
}

/** Save player's garden state to Firestore */
export async function saveCloudSave(uid: string, state: GameState): Promise<void> {
  const path = `users/${uid}/saves/main`;
  const ref = doc(db, 'users', uid, 'saves', 'main');
  const compact = buildCompactSave(state);

  try {
    await setDoc(ref, {
      ownerId: uid,
      version: Math.min(20, Math.max(1, state.version || 4)),
      saveData: compact,
      ownedCount: Math.min(500, Object.keys(state.lv).length),
      coin: Math.min(1000000000, Math.max(0, Math.round(state.coin))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
