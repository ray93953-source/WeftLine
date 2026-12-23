import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  type User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export type AuthProviderId = 'google.com' | 'apple.com' | 'facebook.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithProvider(providerId: AuthProviderId): Promise<User> {
  let provider;
  if (providerId === 'google.com') {
    provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
  } else if (providerId === 'apple.com') {
    provider = new OAuthProvider('apple.com');
    provider.addScope('email');
    provider.addScope('name');
  } else {
    provider = new FacebookAuthProvider();
    provider.addScope('email');
  }

  const credential = await signInWithPopup(auth, provider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const VALID_PROVIDER_IDS: readonly AuthProviderId[] = [
  'google.com',
  'apple.com',
  'facebook.com',
];

function resolveProviderId(user: User, preferred?: AuthProviderId): AuthProviderId {
  if (preferred && VALID_PROVIDER_IDS.includes(preferred)) return preferred;
  const fromData = user.providerData?.[0]?.providerId as AuthProviderId | undefined;
  if (fromData && VALID_PROVIDER_IDS.includes(fromData)) return fromData;
  return 'google.com';
}

export async function syncUserProfile(
  user: User,
  preferredProvider?: AuthProviderId
): Promise<boolean> {
  if (!user.uid || !user.emailVerified) {
    return false;
  }

  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName ?? '').slice(0, 120);
  const email = (user.email ?? '').slice(0, 254);
  const providerId = resolveProviderId(user, preferredProvider);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        providerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        providerId,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SavedUserDataset {
  id: string;
  ownerId: string;
  fileName: string;
  rowCount: number;
  orderCount: number;
  totalRevenue: number;
  csvContent: string;
}

export const MAX_STORED_CSV_CHARS = 250_000;

export async function saveUserDataset(
  user: User,
  input: {
    fileName: string;
    rowCount: number;
    orderCount: number;
    totalRevenue: number;
    csvContent: string;
  }
): Promise<SavedUserDataset | null> {
  if (!user.uid || !user.emailVerified) return null;
  if (input.csvContent.length === 0 || input.csvContent.length > MAX_STORED_CSV_CHARS) {
    return null;
  }

  const datasetId = `ds_${Date.now()}`;
  const path = `users/${user.uid}/datasets/${datasetId}`;
  const cleanFileName = input.fileName.trim().slice(0, 180) || 'uploaded-sales.csv';
  const rowCount = Math.min(50_000, Math.max(1, Math.trunc(input.rowCount)));
  const orderCount = Math.min(50_000, Math.max(1, Math.trunc(input.orderCount)));
  const totalRevenue = Math.max(0, Math.round(input.totalRevenue * 100) / 100);

  try {
    await setDoc(doc(db, 'users', user.uid, 'datasets', datasetId), {
      ownerId: user.uid,
      fileName: cleanFileName,
      rowCount,
      orderCount,
      totalRevenue,
      csvContent: input.csvContent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: datasetId,
      ownerId: user.uid,
      fileName: cleanFileName,
      rowCount,
      orderCount,
      totalRevenue,
      csvContent: input.csvContent,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserDatasets(uid: string): Promise<SavedUserDataset[]> {
  if (!uid) return [];
  const path = `users/${uid}/datasets`;
  try {
    const q = query(
      collection(db, 'users', uid, 'datasets'),
      where('ownerId', '==', uid),
      limit(10)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          fileName: String(data.fileName ?? 'dataset.csv'),
          rowCount: Number(data.rowCount ?? 0),
          orderCount: Number(data.orderCount ?? 0),
          totalRevenue: Number(data.totalRevenue ?? 0),
          csvContent: String(data.csvContent ?? ''),
        };
      })
      .sort((a, b) => b.id.localeCompare(a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserDataset(uid: string, datasetId: string): Promise<void> {
  if (!uid || !datasetId) return;
  const path = `users/${uid}/datasets/${datasetId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'datasets', datasetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
