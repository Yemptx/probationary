
import "server-only";

import { AppUser, Employee, Meeting, ROC, Site } from '@/lib/types';
import { Timestamp } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { add } from 'date-fns';
import { cookies } from 'next/headers';

// Helper: read __session from Next server cookies (async in Next 15)
async function readSessionCookieFromRequest(): Promise<string | null> {
  try {
    const store = await cookies();
    return store.get('__session')?.value ?? null;
  } catch {
    return null;
  }
}

async function getAuthenticatedAppForUser(sessionCookie?: string | null) {
  const cookie = sessionCookie ?? (await readSessionCookieFromRequest());
  if (!cookie) return null;

  try {
    const decoded = await adminAuth.verifySessionCookie(cookie, true);
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    if (!userSnap.exists) return null;

    const userData = userSnap.data() as AppUser | undefined;
    if (!userData?.tenantId) return null;

    return { tenantId: userData.tenantId as string };
  } catch {
    return null;
  }
}


export async function getTenantIdForUser(sessionCookie?: string): Promise<string | null> {
  const user = await getAuthenticatedAppForUser(sessionCookie);
  if (!user) {
    console.error("getTenantIdForUser: Could not get authenticated user.");
    return null;
  }
  return user.tenantId ?? null;
}


export async function getMeetingsForUser(tenantId: string): Promise<Meeting[]> {
  const db = adminDb;
  const meetingsSnapshot = await db.collection(`tenants/${tenantId}/meetings`).get();
  return meetingsSnapshot.docs.map(doc => {
      const data = doc.data();
      const meetingData = Object.fromEntries(
        Object.entries(data).map(([key, value]) =>
          value instanceof Timestamp ? [key, value.toDate().toISOString()] : [key, value]
        )
      );
      return { id: doc.id, ...meetingData } as Meeting;
  });
}

export async function getROCsForUser(tenantId: string): Promise<ROC[]> {
    const db = adminDb;
    const rocsSnapshot = await db.collection(`tenants/${tenantId}/rocs`).get();
    return rocsSnapshot.docs.map(doc => {
      const data = doc.data();
      const rocData = Object.fromEntries(
        Object.entries(data).map(([key, value]) =>
          value instanceof Timestamp ? [key, value.toDate().toISOString()] : [key, value]
        )
      );
      return { id: doc.id, ...rocData } as ROC;
  });
}

export async function getEmployeesForUser(tenantId: string): Promise<Employee[]> {
  const db = adminDb;
  const employeesSnapshot = await db.collection(`tenants/${tenantId}/employees`).get();
    return employeesSnapshot.docs.map(doc => {
      const data = doc.data();
      const employeeData = Object.fromEntries(
        Object.entries(data).map(([key, value]) =>
          value instanceof Timestamp ? [key, value.toDate().toISOString()] : [key, value]
        )
      );
      return { id: doc.id, ...employeeData } as Employee;
  });
}

export async function getSitesForUser(tenantId: string): Promise<Site[]> {
  const db = adminDb;
  const sitesSnapshot = await db.collection(`tenants/${tenantId}/sites`).get();
  return sitesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Site));
}

export async function getEmployeeById(tenantId: string, employeeId: string): Promise<Employee | null> {
  const db = adminDb;
  const employeeDoc = await db.doc(`tenants/${tenantId}/employees/${employeeId}`).get();
  if (!employeeDoc.exists) return null;
  
  const data = employeeDoc.data();
  if (!data) return null;

  // Convert Firestore Timestamps to ISO strings
  const employeeData = Object.fromEntries(
    Object.entries(data).map(([key, value]) => 
      value instanceof Timestamp ? [key, value.toDate().toISOString()] : [key, value]
    )
  );

  return { id: employeeDoc.id, ...employeeData } as Employee;
}


export async function getROCsForEmployee(tenantId: string, employeeId: string): Promise<ROC[]> {
  const db = adminDb;
  const rocsSnapshot = await db.collection(`tenants/${tenantId}/rocs`).where('employeeId', '==', employeeId).get();
  return rocsSnapshot.docs.map(doc => {
      const data = doc.data();
      const rocData = Object.fromEntries(
        Object.entries(data).map(([key, value]) =>
          value instanceof Timestamp ? [key, value.toDate().toISOString()] : [key, value]
        )
      );
      return { id: doc.id, ...rocData } as ROC;
  });
}

export async function getMeetingsForEmployee(tenantId: string, employeeId: string): Promise<Meeting[]> {
  const db = adminDb;
  const meetingsSnapshot = await db.collection(`tenants/${tenantId}/meetings`).where('employeeId', '==', employeeId).get();
  return meetingsSnapshot.docs.map(doc => {
    const data = doc.data();
    const meetingData = Object.fromEntries(
        Object.entries(data).map(([key, value]) =>
        value instanceof Timestamp ? [key, value.toDate().toISOString()] : [key, value]
        )
    );
    return { id: doc.id, ...meetingData } as Meeting;
  });
}

export async function createEmployeeAndMeetings(tenantId: string, employeeData: Omit<Employee, 'id' | 'status' | 'avatarUrl'>): Promise<{employee: Employee}> {
    const db = adminDb;
    const batch = db.batch();

    const employeeRef = db.collection(`tenants/${tenantId}/employees`).doc();
    
    const newEmployee: Omit<Employee, 'id'> = {
        ...employeeData,
        status: 'On Track',
        avatarUrl: `https://picsum.photos/seed/${employeeRef.id}/100/100`, // Use new doc ID for a unique image
    };

    batch.set(employeeRef, {
        ...newEmployee,
        startDate: Timestamp.fromDate(new Date(newEmployee.startDate)),
    });

    const startDate = new Date(employeeData.startDate);

    const meetings: Omit<Meeting, 'id'>[] = [
        { employeeId: employeeRef.id, title: '30 Day Review', date: add(startDate, { days: 30 }).toISOString() },
        { employeeId: employeeRef.id, title: '60 Day Review', date: add(startDate, { days: 60 }).toISOString() },
        { employeeId: employeeRef.id, title: '90 Day Review', date: add(startDate, { days: 90 }).toISOString() },
    ];

    meetings.forEach(meeting => {
        const meetingRef = db.collection(`tenants/${tenantId}/meetings`).doc();
        batch.set(meetingRef, {
          ...meeting,
          // Convert date strings back to Timestamps for Firestore
          date: Timestamp.fromDate(new Date(meeting.date))
        });
    });
    
    await batch.commit();

    return {
        employee: {
            id: employeeRef.id,
            ...newEmployee,
        }
    };
}


export async function extendProbation(tenantId: string, employeeId: string, extensionDays: number, extensionDate: Date): Promise<void> {
    const db = adminDb;
    const batch = db.batch();

    // The new meeting schedule is relative to the date the extension was granted
    const meetings: Omit<Meeting, 'id'>[] = [
        { employeeId: employeeId, title: 'Extension 30 Day Review', date: add(extensionDate, { days: 30 }).toISOString() },
        { employeeId: employeeId, title: 'Extension 60 Day Review', date: add(extensionDate, { days: 60 }).toISOString() },
        { employeeId: employeeId, title: `Extension ${extensionDays} Day Final Review`, date: add(extensionDate, { days: extensionDays }).toISOString() },
    ];

    meetings.forEach(meeting => {
        const meetingRef = db.collection(`tenants/${tenantId}/meetings`).doc();
        batch.set(meetingRef, {
            ...meeting,
            date: Timestamp.fromDate(new Date(meeting.date)),
        });
    });
    
    await batch.commit();
}
