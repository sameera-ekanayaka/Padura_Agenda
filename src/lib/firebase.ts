import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId &&
      !firebaseConfig.apiKey.includes("your_api_key")
  );
}

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

/**
 * Lazily initializes Firebase client services strictly in the browser so
 * `@protobufjs/codegen` inside the Firebase SDK is never evaluated in SSR/Workers.
 */
export async function getFirebaseServices(): Promise<{
  app: FirebaseApp | null;
  db: Firestore | null;
  auth: Auth | null;
}> {
  if (typeof window === "undefined" || !isFirebaseConfigured()) {
    return { app: null, db: null, auth: null };
  }

  if (!appInstance) {
    const { initializeApp, getApps, getApp } = await import("firebase/app");
    appInstance =
      getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!dbInstance && appInstance) {
    const { getFirestore } = await import("firebase/firestore");
    dbInstance = getFirestore(appInstance);
  }
  if (!authInstance && appInstance) {
    const { getAuth } = await import("firebase/auth");
    authInstance = getAuth(appInstance);
  }

  return { app: appInstance, db: dbInstance, auth: authInstance };
}
