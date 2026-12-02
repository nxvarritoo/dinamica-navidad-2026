import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getFirestore, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId
);
export const firebaseProjectId = firebaseConfig.projectId;

let services = null;

function getServices() {
  if (!isFirebaseConfigured) return null;
  if (services) return services;
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  services = { auth: getAuth(app), db: getFirestore(app, 'dinamica-navidad') };
  void setPersistence(services.auth, browserLocalPersistence);
  return services;
}

function bingoDocument() {
  const current = getServices();
  return current ? doc(current.db, 'config', 'bingo') : null;
}

function removeUndefined(value) {
  return JSON.parse(JSON.stringify(value));
}

export function observeFirebaseAuth(callback) {
  const current = getServices();
  if (!current) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(current.auth, callback);
}

export async function loginFirebaseAdmin(email, password) {
  const current = getServices();
  if (!current) throw new Error('Firebase todavía no está configurado.');
  await setPersistence(current.auth, browserLocalPersistence);
  return signInWithEmailAndPassword(current.auth, email, password);
}

export async function logoutFirebaseAdmin() {
  const current = getServices();
  if (current) await signOut(current.auth);
}

export function subscribeBingoConfig(onData, onError = (_error) => {}) {
  const reference = bingoDocument();
  if (!reference) return () => {};
  return onSnapshot(
    reference,
    snapshot => onData(snapshot.exists() ? snapshot.data() : null),
    onError
  );
}

async function writeBingoConfig(payload) {
  const current = getServices();
  const reference = bingoDocument();
  if (!current || !reference) return false;
  if (!current.auth.currentUser) throw new Error('Inicia sesión como administrador en el panel principal.');
  await setDoc(reference, { ...removeUndefined(payload), updatedAt: serverTimestamp() }, { merge: true });
  return true;
}

export const saveRemoteBingoSongs = songs => writeBingoConfig({ songs });
export const saveRemoteBingoSettings = settings => writeBingoConfig({ settings });

