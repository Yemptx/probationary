
'use client';

import { db, auth } from '@/lib/firebase';
import { Employee, Meeting, ROC, Site, AppUser } from '@/lib/types';
import { collection, getDocs, query, where, doc, getDoc } from 'firebase/firestore';

async function getFirebaseUser() {
    if (!auth) throw new Error('Firebase not initialized');
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');
    return user;
}


export async function getTenantIdForUser(): Promise<string | null> {
    if (!db) return null;
    try {
        const fbUser = await getFirebaseUser();
        const userDocRef = doc(db, 'users', fbUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            const userData = userDoc.data() as AppUser;
            return userData.tenantId ?? null;
        }
        return null;
    } catch(e) {
        console.error("Failed to get tenant ID:", e);
        return null;
    }
}

async function getDocsFromCollection<T>(collectionPath: string): Promise<T[]> {
  if (!db) throw new Error('Firestore is not initialized.');
  const querySnapshot = await getDocs(collection(db, collectionPath));
  return querySnapshot.docs.map(doc => {
      const data = doc.data();
      const entityData = Object.fromEntries(
        Object.entries(data).map(([key, value]) =>
          value && typeof value === 'object' && 'toDate' in value ? [key, value.toDate().toISOString()] : [key, value]
        )
      );
      return { id: doc.id, ...entityData } as T;
  });
}

export async function getMeetingsForUser(tenantId: string): Promise<Meeting[]> {
  return getDocsFromCollection<Meeting>(`tenants/${tenantId}/meetings`);
}

export async function getROCsForUser(tenantId: string): Promise<ROC[]> {
    return getDocsFromCollection<ROC>(`tenants/${tenantId}/rocs`);
}

export async function getEmployeesForUser(tenantId: string): Promise<Employee[]> {
  return getDocsFromCollection<Employee>(`tenants/${tenantId}/employees`);
}

export async function getSitesForUser(tenantId: string): Promise<Site[]> {
  return getDocsFromCollection<Site>(`tenants/${tenantId}/sites`);
}

