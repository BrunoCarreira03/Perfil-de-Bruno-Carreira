import { getApp, getApps, initializeApp } from "firebase/app"

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

export const adminEmail = (import.meta.env.VITE_FIREBASE_ADMIN_EMAIL || "").trim().toLowerCase()
const requiredEnvironment = {
  VITE_FIREBASE_API_KEY: config.apiKey,
  VITE_FIREBASE_AUTH_DOMAIN: config.authDomain,
  VITE_FIREBASE_PROJECT_ID: config.projectId,
  VITE_FIREBASE_STORAGE_BUCKET: config.storageBucket,
  VITE_FIREBASE_MESSAGING_SENDER_ID: config.messagingSenderId,
  VITE_FIREBASE_APP_ID: config.appId,
}

export const missingFirebaseConfig = Object.entries(requiredEnvironment)
  .filter(([, value]) => !value)
  .map(([key]) => key)

export const firebaseConfigured = missingFirebaseConfig.length === 0
export const adminConfigured = firebaseConfigured && adminEmail.length > 0
export const missingAdminConfig = adminEmail
  ? missingFirebaseConfig
  : [...missingFirebaseConfig, "VITE_FIREBASE_ADMIN_EMAIL"]
export const firebaseApp = firebaseConfigured
  ? getApps().length
    ? getApp()
    : initializeApp(config)
  : null
