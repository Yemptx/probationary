export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export async function GET() {
  // 1) Check if admin initialised and env present
  const hasB64 = !!process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  const hasRaw = !!process.env.FIREBASE_SERVICE_ACCOUNT;

  // 2) Check cookie presence
  const c = await cookies();
  const session = c.get("__session")?.value || null;

  let decoded: any = null;
  let userDoc: any = null;
  let error: string | null = null;

  try {
    if (session) {
      decoded = await adminAuth.verifySessionCookie(session, false);
      const snap = await adminDb.collection("users").doc(decoded.uid).get();
      userDoc = snap.exists ? snap.data() : null;
    }
  } catch (e: any) {
    error = e?.message ?? String(e);
  }

  return NextResponse.json({
    adminEnv: { FIREBASE_SERVICE_ACCOUNT_BASE64: hasB64, FIREBASE_SERVICE_ACCOUNT: hasRaw },
    hasSessionCookie: !!session,
    decodedUid: decoded?.uid ?? null,
    userDoc,
    error,
  });
}
