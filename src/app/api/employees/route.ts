export const runtime = "nodejs";

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { AppUser, Employee, Site } from '@/lib/types';
import type { QueryDocumentSnapshot } from 'firebase-admin/firestore';

export const dynamic = 'force-dynamic';

function serialize(doc: QueryDocumentSnapshot) {
  const data = doc.data() as Record<string, any>;
  for (const key of Object.keys(data)) {
    const v = data[key];
    if (v && typeof v === 'object' && 'toDate' in v) {
      data[key] = v.toDate().toISOString();
    }
  }
  return { id: doc.id, ...data };
}

export async function GET() {
  try {
    const auth = adminAuth;
    const db = adminDb;
    const sessionCookie = (await cookies()).get('__session')?.value; // ✅


    if (!sessionCookie) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    let uid: string;
    try {
      const decoded = await auth.verifySessionCookie(sessionCookie, true);
      uid = decoded.uid;
    } catch (error) {
      console.error('Error verifying session cookie:', error);
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    const user = userSnap.data() as AppUser;
    const tenantId = user?.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'User is not associated with a tenant' }, { status: 403 });
    }

    const [employeesSnap, sitesSnap] = await Promise.all([
      db.collection(`tenants/${tenantId}/employees`).orderBy('lastName').get(),
      db.collection(`tenants/${tenantId}/sites`).get(),
    ]);

    const employees = employeesSnap.docs.map(serialize) as Employee[];
    const sites = sitesSnap.docs.map(serialize) as Site[];

    const siteMap = new Map(sites.map((s: any) => [s.id, s.name]));
    const employeesWithSiteNames = employees.map((e: any) => ({
      ...e,
      siteName: siteMap.get(e.siteId) || 'N/A',
    }));

    return NextResponse.json({ employees: employeesWithSiteNames, sites });
  } catch (err: any) {
    console.error('Error in /api/employees:', err);
    // Check if the error is due to Firebase Admin SDK not being initialized
    if (err.message.includes('FIREBASE_SERVICE_ACCOUNT')) {
         return NextResponse.json({ error: 'Server not configured for authentication. FIREBASE_SERVICE_ACCOUNT is not set.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 });
  }
}
