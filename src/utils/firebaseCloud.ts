import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  Auth,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  Firestore,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import type { Recipe } from '../data/benelgaData';
import type { LabCatalogPayload, PendingLabImage } from './catalogStore';

export const OWNER_EMAIL = 'receitasdabenelga@gmail.com';

// Public Firebase Web client config (safe in frontend bundles; enforced by firestore.rules)
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAntmdWel7QkipRs4gyjDutZWA_FdEKgls',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'receitas-da-benelga.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'receitas-da-benelga',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'receitas-da-benelga.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '239290718443',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:239290718443:web:077b78b3ebb2853ffac6ae',
};

declare global {
  interface Window {
    BenelgaNative?: {
      isNativeApk?: () => boolean;
      signInWithGoogle?: () => void;
      signOutGoogle?: () => void;
      speakPortuguese?: (text: string) => void;
      stopSpeaking?: () => void;
      setKeepScreenOn?: (keep: boolean) => void;
      shareText?: (title: string, text: string) => void;
      printCurrentPage?: (jobName: string) => void;
    };
    __benelgaOnNativeGoogleIdToken?: (idToken: string | null, errorMsg: string | null) => void;
  }
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
      FIREBASE_CONFIG.authDomain &&
      FIREBASE_CONFIG.projectId &&
      FIREBASE_CONFIG.appId
  );
}

export function getFirebaseServices(): { app: FirebaseApp; auth: Auth; db: Firestore } | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
    // Complete any pending popup-blocked redirect sign-in silently
    void getRedirectResult(cachedAuth).catch(() => undefined);
  }
  if (!cachedDb) {
    try {
      cachedDb = initializeFirestore(cachedApp, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      cachedDb = getFirestore(cachedApp);
    }
  }
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export function isRunningInNativeApk(): boolean {
  try {
    return Boolean(window.BenelgaNative?.isNativeApk?.());
  } catch {
    return false;
  }
}

export function speakStepPortuguese(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  try {
    if (isRunningInNativeApk() && typeof window.BenelgaNative?.speakPortuguese === 'function') {
      window.BenelgaNative.speakPortuguese(clean);
      return true;
    }
  } catch {
    // fallback to Web Speech API
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'pt-PT';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeakingStep(): void {
  try {
    if (isRunningInNativeApk() && typeof window.BenelgaNative?.stopSpeaking === 'function') {
      window.BenelgaNative.stopSpeaking();
    }
  } catch {
    // ignore
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function setDeviceKeepAwake(keep: boolean): void {
  try {
    if (isRunningInNativeApk() && typeof window.BenelgaNative?.setKeepScreenOn === 'function') {
      window.BenelgaNative.setKeepScreenOn(keep);
    }
  } catch {
    // ignore
  }
}

export function printRecipeDocument(jobName: string): void {
  try {
    if (isRunningInNativeApk() && typeof window.BenelgaNative?.printCurrentPage === 'function') {
      window.BenelgaNative.printCurrentPage(jobName || 'Receitas da Benelga');
      return;
    }
  } catch {
    // fallback to browser print
  }
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
  }
}

export function isOwnerEmail(email: string | null | undefined, emailVerified?: boolean): boolean {
  if (!email) return false;
  if (emailVerified === false) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

// Firestore throws if any nested object contains `undefined`
function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function mediaDocKey(relPath: string): string {
  return relPath.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

// ---------------- Google / Gmail Sign-In ----------------

export async function signInWithGoogleAccount(): Promise<User> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase ainda não está configurado neste ambiente.');
  }
  const { auth } = services;

  // Native Android APK bridge (avoids Google WebView 403 disallowed_useragent)
  if (isRunningInNativeApk() && typeof window.BenelgaNative?.signInWithGoogle === 'function') {
    const idToken = await new Promise<string>((resolve, reject) => {
      const timeoutId = window.setTimeout(() => {
        window.__benelgaOnNativeGoogleIdToken = undefined;
        reject(new Error('Tempo esgotado ao abrir seletor de contas Google.'));
      }, 90000);

      window.__benelgaOnNativeGoogleIdToken = (token, errorMsg) => {
        window.clearTimeout(timeoutId);
        window.__benelgaOnNativeGoogleIdToken = undefined;
        if (errorMsg) {
          reject(new Error(errorMsg));
        } else if (!token) {
          reject(new Error('Início de sessão Google cancelado.'));
        } else {
          resolve(token);
        }
      };

      try {
        window.BenelgaNative!.signInWithGoogle!();
      } catch (err) {
        window.clearTimeout(timeoutId);
        window.__benelgaOnNativeGoogleIdToken = undefined;
        reject(err instanceof Error ? err : new Error('Erro ao abrir conta Google nativa.'));
      }
    });

    const cred = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, cred);
    return result.user;
  }

  // Standard Web / PWA Google Sign-In Popup (redirect fallback if popup blocked)
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider);
      throw new Error('A redirecionar para o início de sessão Google…');
    }
    throw err;
  }
}

export async function signOutGoogleAccount(): Promise<void> {
  try {
    window.BenelgaNative?.signOutGoogle?.();
  } catch {
    // ignore
  }
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

export interface GoogleAuthState {
  user: User | null;
  authLoading: boolean;
  isOwner: boolean;
  authError: string;
  isNativeApk: boolean;
  isConfigured: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useGoogleAuth(): GoogleAuthState {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(configured);
  const [authError, setAuthError] = useState('');
  const isNativeApk = isRunningInNativeApk();

  useEffect(() => {
    const services = getFirebaseServices();
    if (!services) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(services.auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const signIn = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domínio não autorizado no Firebase (${window.location.hostname}). Adicione-o em Authentication → Domínios autorizados.`
        );
        return;
      }
      setAuthError(err instanceof Error ? err.message : 'Não foi possível entrar com o Google.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError('');
    await signOutGoogleAccount();
  }, []);

  const isOwner = Boolean(user && isOwnerEmail(user.email, user.emailVerified));

  return {
    user,
    authLoading,
    isOwner,
    authError,
    isNativeApk,
    isConfigured: configured,
    signIn,
    signOut: handleSignOut,
  };
}

// ---------------- Real-Time Firestore Catalog & Media Sync ----------------

export function subscribeCloudCatalog(
  onCatalog: (catalog: LabCatalogPayload) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const services = getFirebaseServices();
  if (!services) return () => undefined;

  return onSnapshot(
    doc(services.db, 'lab_state', 'catalog'),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as LabCatalogPayload;
      if (data && typeof data === 'object') {
        onCatalog(data);
      }
    },
    (err) => onError?.(err)
  );
}

export function subscribeCloudMedia(
  onMediaMap: (mediaMap: Record<string, string>) => void
): Unsubscribe {
  const services = getFirebaseServices();
  if (!services) return () => undefined;

  return onSnapshot(
    collection(services.db, 'lab_media'),
    (snap) => {
      const map: Record<string, string> = {};
      snap.forEach((d) => {
        const data = d.data() as {
          relPath?: string;
          thumbRelPath?: string;
          fullDataUrl?: string;
          thumbDataUrl?: string;
        };
        if (data.relPath && data.fullDataUrl) {
          map[data.relPath] = data.fullDataUrl;
        }
        if (data.thumbRelPath && data.thumbDataUrl) {
          map[data.thumbRelPath] = data.thumbDataUrl;
        }
      });
      onMediaMap(map);
    },
    () => undefined
  );
}

export async function publishCloudCatalog(
  catalog: LabCatalogPayload,
  pendingImages: PendingLabImage[] = [],
  onProgress?: (msg: string) => void
): Promise<{ ok: true } | { ok: false; error: string }> {
  const services = getFirebaseServices();
  if (!services) {
    return { ok: false, error: 'Firebase não está configurado.' };
  }
  try {
    for (let i = 0; i < pendingImages.length; i += 1) {
      const img = pendingImages[i];
      onProgress?.(`A sincronizar foto ${i + 1} de ${pendingImages.length} na cloud…`);
      await setDoc(doc(services.db, 'lab_media', mediaDocKey(img.relPath)), {
        relPath: img.relPath,
        thumbRelPath: img.thumbRelPath,
        fullDataUrl: img.previewDataUrl,
        thumbDataUrl: img.thumbDataUrl,
        mimeType: 'image/webp',
        updatedAt: new Date().toISOString(),
      });
    }

    onProgress?.('A sincronizar catálogo ao vivo…');
    await setDoc(doc(services.db, 'lab_state', 'catalog'), stripUndefined(catalog));
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao guardar na cloud.';
    return { ok: false, error: msg };
  }
}

export function subscribeOwnerDrafts(
  uid: string,
  onDrafts: (drafts: Recipe[]) => void
): Unsubscribe {
  const services = getFirebaseServices();
  if (!services || !uid) return () => undefined;

  return onSnapshot(
    doc(services.db, 'lab_drafts', uid),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { customRecipes?: Recipe[] };
      if (Array.isArray(data?.customRecipes)) {
        onDrafts(data.customRecipes);
      }
    },
    () => undefined
  );
}

export async function saveOwnerDraftsCloud(uid: string, drafts: Recipe[]): Promise<void> {
  const services = getFirebaseServices();
  if (!services || !uid) return;
  await setDoc(doc(services.db, 'lab_drafts', uid), {
    version: 1,
    updatedAt: new Date().toISOString(),
    customRecipes: stripUndefined(drafts),
  });
}

export function subscribeUserFavorites(
  uid: string,
  onSavedIds: (ids: string[]) => void
): Unsubscribe {
  const services = getFirebaseServices();
  if (!services || !uid) return () => undefined;

  return onSnapshot(
    doc(services.db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { savedIds?: string[] };
      if (Array.isArray(data?.savedIds)) {
        onSavedIds(data.savedIds);
      }
    },
    () => undefined
  );
}

export async function saveUserFavoritesCloud(uid: string, savedIds: string[]): Promise<void> {
  const services = getFirebaseServices();
  if (!services || !uid) return;
  await setDoc(doc(services.db, 'users', uid), {
    savedIds: savedIds.slice(0, 500),
    updatedAt: new Date().toISOString(),
  });
}
