
'use client';

import React, { useState, useEffect, useContext, createContext, useCallback } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut,
  User as FirebaseAuthUser 
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { AppUser } from '@/lib/types';

interface AuthContextType {
  user: AppUser | null;
  firebaseUser: FirebaseAuthUser | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<FirebaseAuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  firebaseUser: null,
  loading: true,
  signIn: async () => { throw new Error('AuthContext not provided'); },
  signOut: async () => { throw new Error('AuthContext not provided'); },
});

// Helper function to call the session API
async function createSession(idToken: string) {
  try {
    const res = await fetch('/api/auth/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken }),
      credentials: 'include', // Send cookies with the request
    });
    if (!res.ok) {
        throw new Error('Failed to create session');
    }
    return await res.json();
  } catch (error) {
    console.error('Error creating session:', error);
    // This allows the app to continue working even if session creation fails
    // (e.g. if the server isn't running the admin sdk)
    return null;
  }
}

// Helper to clear the session cookie
async function clearSession() {
  try {
     await fetch('/api/auth/sessions', { 
         method: 'DELETE',
         credentials: 'include', // Send cookies with the request
    });
  } catch (error) {
     console.error('Error clearing session:', error);
  }
}


export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseAuthUser | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeUserSnapshot: () => void = () => {};

    const handleAuthStateChanged = (newFirebaseUser: FirebaseAuthUser | null) => {
      setFirebaseUser(newFirebaseUser);
      unsubscribeUserSnapshot(); // Unsubscribe from previous user's snapshot listener

      if (newFirebaseUser) {
        if (!db) {
            console.warn("Firebase is not configured. Using mock user.");
            setUser({
              uid: 'superadmin',
              email: 'superadmin@probationary.app',
              displayName: 'Super Admin (Mock)',
              role: 'SUPERADMIN',
              tenantId: 'tenant-1',
              siteIds: [],
            });
            setLoading(false);
            return;
        }

        const userRef = doc(db, 'users', newFirebaseUser.uid);
        unsubscribeUserSnapshot = onSnapshot(userRef, (snapshot) => {
           if (snapshot.exists()) {
              const userData = snapshot.data();
              setUser({
                uid: newFirebaseUser.uid,
                email: newFirebaseUser.email,
                displayName: userData.displayName || newFirebaseUser.email,
                role: userData.role || 'MANAGER',
                tenantId: userData.tenantId,
                siteIds: userData.siteIds || []
              });
           } else {
             console.error(`User document not found for UID: ${newFirebaseUser.uid}`);
             setUser(null);
           }
           setLoading(false);
        }, (error) => {
            console.error("Error with user profile snapshot listener:", error);
            setUser(null);
            setLoading(false);
        });
      } else {
        // User is logged out
        setUser(null);
        setLoading(false);
      }
    };

    let unsubscribeAuth: () => void;
    if (auth) {
        unsubscribeAuth = onAuthStateChanged(auth, handleAuthStateChanged);
    } else {
        handleAuthStateChanged(null); // Run once if Firebase not configured
    }

    return () => {
        if (unsubscribeAuth) unsubscribeAuth();
        unsubscribeUserSnapshot(); // Final cleanup on unmount
    };
  }, []);

  const handleSignIn = useCallback(async (email: string, pass: string) => {
    if (!auth) throw new Error("Firebase is not configured.");
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    const idToken = await userCredential.user.getIdToken();
    
    // Create the server-side session cookie
    await createSession(idToken);
    
    return userCredential.user;
  }, []);

  const handleSignOut = useCallback(async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
    // Clear the server-side session cookie
    await clearSession();
  }, []);

  const value = {
    user,
    firebaseUser,
    loading,
    signIn: handleSignIn,
    signOut: handleSignOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  return useContext(AuthContext);
};
