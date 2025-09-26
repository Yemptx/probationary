export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";

export async function POST(req: Request) {
  // be tolerant to empty body while debugging
  const body = await req.json().catch(() => ({} as any));
  const idToken = body?.idToken;
  if (!idToken) {
    return NextResponse.json({ ok: false, reason: "missing-idToken" }, { status: 400 });
  }

  const expiresInMs = 5 * 24 * 60 * 60 * 1000; // 5 days
  const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn: expiresInMs });

  // NOTE:
  // - no 'domain' attribute (scopes to current origin automatically)
  // - sameSite 'lax' works best for first-party dev flows
  // - keep 'secure: true' (Workstations is HTTPS)
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: "__session",
    value: sessionCookie,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(expiresInMs / 1000),
  });
  return res;
}
