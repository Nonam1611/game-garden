import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { GameState } from './types';
import { buildCompactSave } from './compactSave';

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
export async function loadCloudSave(
  uid: string
): Promise<{ saveData: Partial<GameState>; updatedAt: string } | null> {
  const path = `users/${uid}/saves/main`;
  const ref = doc(db, 'users', uid, 'saves', 'main');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as CloudSavePayload;
    if (data && data.saveData && typeof data.saveData === 'object') {
      const at = data.updatedAt as { toDate?: () => Date } | undefined;
      return {
        saveData: data.saveData as Partial<GameState>,
        updatedAt: (at?.toDate?.() ?? new Date(0)).toISOString(),
      };
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/** Save player's garden state to Firestore */
export async function saveCloudSave(uid: string, state: GameState): Promise<string> {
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
  return (await loadCloudSave(uid))?.updatedAt ?? new Date().toISOString();
}
