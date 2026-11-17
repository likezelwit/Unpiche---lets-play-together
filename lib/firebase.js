// lib/firebase.js — Inisialisasi Firebase (dibuat malas, hanya di browser).
// Config web Firebase bukan rahasia (keamanan data diatur oleh database.rules.json), jadi aman ada di kode.
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const config = {
  apiKey: 'AIzaSyDt84NYzpMTTBIGUOqG_KAS0oLrV4mlZEo',
  authDomain: 'unpivhe.firebaseapp.com',
  projectId: 'unpivhe',
  storageBucket: 'unpivhe.firebasestorage.app',
  messagingSenderId: '384865615904',
  appId: '1:384865615904:web:c5416d00b47b71ae7bfc45',
  databaseURL: 'https://unpivhe-default-rtdb.asia-southeast1.firebasedatabase.app',
};

let cache = null;
export function ambilFirebase() {
  if (cache) return cache;
  const app = getApps().length ? getApp() : initializeApp(config);
  cache = { app, auth: getAuth(app), db: getDatabase(app) };
  return cache;
}
