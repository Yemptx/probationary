
'use client';

import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

// This is a client-side wrapper that handles auth state and renders the AppShell.
function AppLayoutClient({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [isInitialCheck, setIsInitialCheck] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      setIsInitialCheck(false);
      if (!user) {
        router.replace('/signin');
      }
    }
  }, [user, authLoading, router]);

  if (isInitialCheck) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    // Return null while redirecting to prevent flashing the page.
    return null;
  }

  return <AppShell>{children}</AppShell>;
}


// This is the main layout for the authenticated section of the app.
// It's a Server Component that passes its children to the client-side wrapper.
export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <AppLayoutClient>{children}</AppLayoutClient>
  );
}
