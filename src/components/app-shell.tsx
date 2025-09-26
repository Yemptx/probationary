
'use client';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LayoutDashboard, Users, Settings, Briefcase, LogOut, Calendar, PlusSquare } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Button } from './ui/button';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/calendar-new', label: 'New Calendar', icon: PlusSquare },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  
  const getInitials = (name?: string | null) => {
    if (!name) return 'U';
    // Handle cases where name might be an email
    if (name.includes('@')) {
        return name.charAt(0).toUpperCase();
    }
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const displayName = user?.displayName && user.displayName !== user.email ? user.displayName : 'User';

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2 p-2">
            <Briefcase className="w-7 h-7 text-primary" />
            <h1 className="text-xl font-semibold font-headline">Probationary</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.label}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={item.label}
                  className="justify-start"
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-2">
            <div className="flex items-center gap-3 p-2 rounded-md bg-sidebar-accent">
                <Avatar className="w-9 h-9">
                  {/* In a real app, user.avatarUrl would be used */}
                  <AvatarImage src={`https://picsum.photos/seed/${user?.uid}/100/100`} alt={displayName} data-ai-hint="person portrait" />
                  <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col truncate">
                  <span className="text-sm font-semibold truncate">{displayName}</span>
                  <span className="text-xs text-sidebar-foreground/70 truncate">{user?.email || 'No email'}</span>
                </div>
                <Button variant="ghost" size="icon" className="ml-auto shrink-0" onClick={signOut} title="Sign Out">
                    <LogOut />
                </Button>
            </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="bg-muted/40">
        <header className="flex items-center justify-start h-14 p-4 border-b bg-background sm:justify-between">
          <SidebarTrigger className="sm:hidden"/>
          <div>{/* Future header content like global search */}</div>
        </header>
        <main className="p-4 lg:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
