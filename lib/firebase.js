// lib/firebase.js — Inisialisasi Firebase (dibuat malas, hanya di browser).
// Config web Firebase membaca NEXT_PUBLIC_FIREBASE_* dengan fallback konfigurasi project UnpicHe.
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDt84NYzpMTTBIGUOqG_KAS0oLrV4mlZEo',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'unpivhe.firebaseapp.com',
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || 'https://unpivhe-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'unpivhe',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'unpivhe.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '384865615904',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:384865615904:web:c5416d00b47b71ae7bfc45',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-RZNF7P2L41',
};

let cache = null;
export function ambilFirebase() {
  if (cache) return cache;
  const app = getApps().length ? getApp() : initializeApp(config);
  cache = { app, auth: getAuth(app), db: getDatabase(app) };
  return cache;
}
