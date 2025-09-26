// src/lib/firebase-admin.ts
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function loadServiceAccount() {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (b64) {
    try {
      const json = Buffer.from(b64, 'base64').toString('utf8');
      return JSON.parse(json);
    } catch (e) {
      throw new Error('Failed to parse FIREBASE_SERVICE_ACCOUNT_BASE64');
    }
  }

  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      throw new Error('Failed to parse FIREBASE_SERVICE_ACCOUNT (JSON must be single-line)');
    }
  }

  throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_BASE64 or FIREBASE_SERVICE_ACCOUNT');
}

const app = getApps()[0] ?? initializeApp({ credential: cert(loadServiceAccount()) });

export const adminAuth = getAuth(app);
export const adminDb = getFirestore(app);

// Optional: tiny debug to confirm it ran at least once (safe to keep during setup)
if (process.env.NODE_ENV !== 'production') {
  console.log('[firebase-admin] Admin initialised:', !!app);
}
