import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface Services {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

export interface ServicesOptions {
  config: FirebaseWebConfig;
  useEmulator: boolean;
  /** Use a different name per simulated device in tests. */
  appName?: string;
  /** Override local emulator endpoints for isolated test environments. */
  emulator?: { auth: string; firestoreHost: string; firestorePort: number };
}

/** Ports from firebase.json. */
export const EMULATOR = { auth: 'http://127.0.0.1:9099', firestoreHost: '127.0.0.1', firestorePort: 8080 } as const;

/**
 * In emulator mode the project is always this demo project. Emulated data can never mix with a
 * real project, and a real project's config can never point the emulator at real data.
 */
export const EMULATOR_CONFIG: FirebaseWebConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'demo-christmas-express.firebaseapp.com',
  projectId: 'demo-christmas-express',
  storageBucket: 'demo-christmas-express.appspot.com',
  messagingSenderId: '0',
  appId: '1:0:web:demo',
};

export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super('Game services are not connected yet.');
    this.name = 'FirebaseNotConfiguredError';
  }
}

export function createServices({ config, useEmulator, appName = '[DEFAULT]', emulator = EMULATOR }: ServicesOptions): Services {
  const existing = getApps().find((app) => app.name === appName);
  const app = existing ?? initializeApp(useEmulator ? EMULATOR_CONFIG : config, appName);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (!existing && useEmulator) {
    connectAuthEmulator(auth, emulator.auth, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator.firestoreHost, emulator.firestorePort);
  }
  return { app, auth, db };
}

/** Build the services from the VITE_ variables. Called once, lazily, from the browser. */
export function servicesFromEnv(): Services {
  const env = import.meta.env;
  const useEmulator = env.VITE_USE_FIREBASE_EMULATOR === 'true';
  const config: FirebaseWebConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim() ?? '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() ?? '',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() ?? '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '',
    appId: env.VITE_FIREBASE_APP_ID?.trim() ?? '',
  };
  if (!useEmulator && Object.values(config).some((value) => value === '' || value.startsWith('PLACEHOLDER'))) {
    throw new FirebaseNotConfiguredError();
  }
  return createServices({ config, useEmulator });
}
