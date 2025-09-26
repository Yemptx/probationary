'use client';

import { useEffect, useRef, useState } from 'react';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Briefcase } from 'lucide-react';

// Wait for a Firebase user and return a fresh ID token
async function getFreshIdToken(): Promise<string> {
  const auth = getAuth();
  const user: User | null =
    auth.currentUser ??
    await new Promise<User>((resolve, reject) => {
      const unsub = onAuthStateChanged(
        auth,
        u => {
          unsub();
          if (u) resolve(u);
          else reject(new Error('No user after sign-in'));
        },
        err => {
          unsub();
          reject(err);
        }
      );
    });
  return user.getIdToken(true);
}

async function setSessionCookie() {
  const idToken = await getFreshIdToken();
  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to set session cookie');
}

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);   // shows when we’re setting the cookie
  const didSyncRef = useRef(false);                // avoid double POSTs
  const { signIn, user } = useAuth();
  const router = useRouter();

  // If a user already exists (e.g., they were logged in from before), make sure the
  // server session cookie is created once, then go to /dashboard.
  useEffect(() => {
    (async () => {
      if (user && !didSyncRef.current) {
        try {
          didSyncRef.current = true;
          setSyncing(true);
          await setSessionCookie();
          router.replace('/dashboard');
        } catch (e: any) {
          // If this ever fails, show the page so they can click the button to retry
          setError(e?.message ?? 'Failed to create server session.');
          didSyncRef.current = false;
        } finally {
          setSyncing(false);
        }
      }
    })();
  }, [user, router]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);  // your hook signs in on the client
      // cookie will be set by the effect above when `user` becomes truthy
    } catch (err: any) {
      let errorMessage = 'An unexpected error occurred.';
      if (err?.code) {
        switch (err.code) {
          case 'auth/user-not-found':
          case 'auth/wrong-password':
          case 'auth/invalid-credential':
            errorMessage = 'Invalid email or password. Please try again.';
            break;
          case 'auth/too-many-requests':
            errorMessage = 'Too many failed login attempts. Please try again later.';
            break;
          default:
            errorMessage = err.message ?? errorMessage;
        }
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Optional manual “Fix session” button (useful if something races)
  const fixSessionNow = async () => {
    setError(null);
    try {
      setSyncing(true);
      await setSessionCookie();
      router.replace('/dashboard');
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create server session.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40">
      <div className="flex items-center gap-2 p-2 mb-4">
        <Briefcase className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-semibold font-headline">Probationary.app</h1>
      </div>

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Sign In</CardTitle>
          <CardDescription>Enter your credentials to access your account.</CardDescription>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Sign-in / Session Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || syncing}
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading || syncing}
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading || syncing}>
              {loading ? 'Signing in...' : syncing ? 'Syncing session…' : 'Sign In'}
            </Button>
          </form>

          {user && (
            <div className="mt-4">
              <Button variant="secondary" className="w-full" onClick={fixSessionNow} disabled={syncing}>
                {syncing ? 'Syncing session…' : 'Fix session & continue'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
