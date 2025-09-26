'use client';

import * as React from 'react';
import { useMemo, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import {
  addMonths, format, isSameDay, isSameMonth,
  parseISO, startOfDay, startOfToday
} from 'date-fns';
import {
  AlertTriangle, Calendar as CalendarIcon, ChevronLeft, ChevronRight,
  Filter, Plus, StickyNote, UserPlus, Users
} from 'lucide-react';
import { useQuery, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

import {
  getEmployeesForUser, getMeetingsForUser, getROCsForUser, getTenantIdForUser
} from '@/lib/firestore-client';

/* shadcn/ui */
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

/* If your project’s types don’t export MeetingCalendarEvent etc.,
   keep things simple and type the calendar events as `any` */
import type { Employee, Meeting, ROC, CalendarEvent } from '@/lib/types';

/* ---------- Data mappers ---------- */
function transformDataToCalendarEvents(
  employees: Employee[],
  meetings: Meeting[],
  rocs: ROC[],
): CalendarEvent[] {
  const employeeMap = new Map(employees.map(e => [e.id, e]));
  const completedMeetingTypes = new Map<string, Set<string>>();

  rocs.forEach(roc => {
    if (roc.meetingCompleted) {
      if (!completedMeetingTypes.has(roc.employeeId)) {
        completedMeetingTypes.set(roc.employeeId, new Set());
      }
      completedMeetingTypes.get(roc.employeeId)!.add(roc.type);
    }
  });

  // Avoid missing type errors by keeping this array `any[]`
  const meetingEvents = meetings
    .filter(meeting => !!meeting?.date)
    .map(meeting => {
      const person = employeeMap.get(meeting.employeeId);
      if (!person) return null;

      const isCompleted = completedMeetingTypes.get(person.id)?.has(meeting.title);
      let status: CalendarEvent['status'] = 'upcoming';
      if (isCompleted) status = 'completed';
      else if (new Date(meeting.date) < new Date()) status = 'overdue';

      return {
        id: meeting.id,
        kind: 'meeting' as const,
        title: `${meeting.title} – ${person.firstName} ${person.lastName}`,
        date: meeting.date,
        person,
        meeting,
        status,
        siteId: person.siteId,
      };
    })
    .filter(Boolean) as any[];

  const startEvents = employees
    .filter(e => !!e.startDate)
    .map(e => ({
      id: `start-${e.id}`,
      kind: 'lifecycle' as const,
      milestone: 'start' as const,
      title: `New starter – ${e.firstName} ${e.lastName}`,
      date: e.startDate!,
      person: e,
      status: 'info' as const,
      siteId: e.siteId,
    }));

  return [...meetingEvents, ...startEvents] as any[];
}

/* ---------- Helpers ---------- */
const statusBadge = (status?: CalendarEvent['status']) => {
  if (!status) return null;
  const map: Record<string, { label: string; className: string }> = {
    upcoming:  { label: 'Upcoming',  className: 'bg-blue-100 text-blue-800' },
    completed: { label: 'Completed', className: 'bg-green-100 text-green-800' },
    overdue:   { label: 'Overdue',   className: 'bg-red-100 text-red-800' },
    info:      { label: 'Info',      className: 'bg-gray-100 text-gray-800' },
    draft:     { label: 'Draft',     className: 'bg-yellow-100 text-yellow-800' },
  };
  const cfg = map[status] ?? { label: status, className: 'bg-gray-100 text-gray-800' };
  return <Badge variant="outline" className={cn('capitalize', cfg.className)}>{cfg.label}</Badge>;
};

function eventsForDay(date: Date | undefined, events: CalendarEvent[]) {
  if (!date) return [];
  const d0 = startOfDay(date);
  return events
    .filter(e => e.date && isSameDay(startOfDay(parseISO(e.date)), d0))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- Day cell (FIXED HEIGHT) ---------- */
function DayCell({
  day, events, inMonth, selected,
}: {
  day: Date; events: CalendarEvent[]; inMonth: boolean; selected?: boolean;
}) {
  const todays = useMemo(() => eventsForDay(day, events), [day, events]);
  const count = todays.length;
  const overdue = todays.some(e => e.status === 'overdue');

  return (
    <div
      className={cn(
        'w-full h-full rounded-xl select-none overflow-hidden',
        'grid grid-rows-[20px_1fr_20px] gap-1 p-2 box-border',
        inMonth ? 'bg-card' : 'bg-transparent',
        selected && 'border border-primary/60 bg-primary/10'
      )}
    >
      <div className="text-xs text-muted-foreground flex items-center gap-1">
        <span>{day.getDate()}</span>
        {overdue && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <AlertTriangle className="h-3 w-3 text-destructive" />
              </TooltipTrigger>
              <TooltipContent>Overdue item(s)</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      <div className="flex items-start -space-x-2 overflow-hidden">
        {todays.slice(0, 3).map((e: any) => (
          <Avatar key={e.id} className="h-5 w-5 border bg-background shrink-0">
            <AvatarImage src={e.person?.avatarUrl} />
            <AvatarFallback className="text-[10px]">
              {e.person?.firstName?.[0]}{e.person?.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
        ))}
        {count > 3 && (
          <span className="ml-2 text-[10px] text-muted-foreground">+{count - 3}</span>
        )}
      </div>

      <div className="flex items-end justify-end">
        {count > 0 && (
          <Badge variant="secondary" className="text-[10px] leading-none h-5 px-2">
            {count} {count === 1 ? 'item' : 'items'}
          </Badge>
        )}
      </div>
    </div>
  );
}

/* ---------- Cards ---------- */
function MeetingCard({ e }: { e: any }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base">{e.meeting?.title}</CardTitle>
          <CardDescription className="flex items-center gap-2 mt-1">
            <Avatar className="h-6 w-6">
              <AvatarImage src={e.person?.avatarUrl} />
              <AvatarFallback>{e.person?.firstName?.[0]}{e.person?.lastName?.[0]}</AvatarFallback>
            </Avatar>
            {e.person?.firstName} {e.person?.lastName}
          </CardDescription>
        </div>
        {statusBadge(e.status)}
      </CardHeader>
      <CardFooter className="flex gap-2">
        <Button size="sm" asChild><a href={`/employees/${e.person?.id}`}>View details</a></Button>
      </CardFooter>
    </Card>
  );
}

function LifecycleCard({ e }: { e: any }) {
  const icon = e.milestone === 'start' ? <UserPlus className="h-4 w-4" /> : <Users className="h-4 w-4" />;
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base flex items-center gap-2">{icon}{e.title}</CardTitle>
          <CardDescription>{e.person?.siteId}</CardDescription>
        </div>
        {statusBadge(e.status)}
      </CardHeader>
      <CardFooter>
        <Button size="sm" variant="outline" asChild><a href={`/employees/${e.person?.id}`}>View Employee</a></Button>
      </CardFooter>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border bg-card text-card-foreground p-8 flex flex-col items-center justify-center gap-4 text-center">
      <CalendarIcon className="h-10 w-10 text-muted-foreground" />
      <h3 className="font-semibold">No items scheduled</h3>
      <p className="text-sm text-muted-foreground">There are no meetings or other events for this day.</p>
    </div>
  );
}

/* ---------- Page ---------- */
function CalendarPage() {
  const today = startOfToday();
  const [currentMonth, setCurrentMonth] = React.useState<Date>(today);
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(today);
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'meeting' | 'roc' | 'lifecycle'>('all');

  const { data, isLoading } = useQuery({
    queryKey: ['calendarData', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const tenantId = await getTenantIdForUser();
      if (!tenantId) throw new Error('User tenant not found.');
      const [meetings, employees, rocs] = await Promise.all([
        getMeetingsForUser(tenantId),
        getEmployeesForUser(tenantId),
        getROCsForUser(tenantId),
      ]);
      return transformDataToCalendarEvents(employees, meetings, rocs);
    },
    staleTime: 5 * 60 * 1000,
  });

  const events = useMemo(() => (data ?? []), [data]);

  const filteredForSelectedDay = useMemo(() => {
    const dayEvents = eventsForDay(selectedDate, events);
    return dayEvents.filter(
      (e: any) => (filter === 'all' ? true : e.kind === filter) &&
                  (query ? e.title?.toLowerCase().includes(query.toLowerCase()) : true)
    );
  }, [selectedDate, filter, query, events]);

  const components = {
    Caption: () => null,
    DayContent: (props: any) => {
      const { date, activeModifiers } = props;
      return (
        <DayCell
          day={date}
          events={events}
          inMonth={isSameMonth(date, currentMonth)}
          selected={!!activeModifiers?.selected}
        />
      );
    },
  } as any;

  return (
    <div className="mx-auto max-w-7xl px-4 space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-lg font-medium w-40 text-center font-headline">
            {format(currentMonth, 'MMMM yyyy')}
          </div>
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="secondary" className="ml-2" onClick={() => { setCurrentMonth(today); setSelectedDate(today); }}>
            Today
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search day events…" className="w-56 pl-8" />
            <Filter className="h-4 w-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          </div>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="meeting">Meetings</TabsTrigger>
              <TabsTrigger value="lifecycle">Lifecycle</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Calendar + Day summary */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="rounded-2xl border p-3 bg-card">
          {isLoading ? (
            <Skeleton className="w-full h-[520px]" />
          ) : (
            <DayPicker
              mode="single"
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              selected={selectedDate}
              onSelect={setSelectedDate}
              components={components}
              showOutsideDays
              weekStartsOn={1}
              className="rdp-custom"
              /* Cast to any so TS stops complaining about keys like `day_button` */
              classNames={{
                nav: 'hidden',
                caption: 'hidden',
                head_cell: 'text-xs text-muted-foreground font-normal',
                row: '',
                cell: 'p-0',
                day: 'p-0',
                day_button: 'w-full h-full rounded-xl focus:outline-none focus-visible:ring-0',
                outside: 'opacity-45',
              } as any}
            />
          )}
        </div>

        <aside className="flex flex-col gap-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {selectedDate ? format(selectedDate, 'EEEE, d MMM yyyy') : 'Select a date'}
              </CardTitle>
              <CardDescription>
                {(() => {
                  if (isLoading) return 'Loading...';
                  const dEvents = eventsForDay(selectedDate, events);
                  if (!selectedDate || dEvents.length === 0) return 'No items scheduled.';
                  return `${dEvents.length} item(s) scheduled for this day.`;
                })()}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
              <CardDescription>Do something for this day</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2 flex-wrap">
              <Button size="sm" disabled><Plus className="h-4 w-4 mr-1" />Create meeting</Button>
              <Button variant="outline" size="sm" disabled><StickyNote className="h-4 w-4 mr-1" />Add note</Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Day Items */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Day Items</h2>
          <Separator className="flex-1 ml-4" />
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {!isLoading && filteredForSelectedDay.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredForSelectedDay.map((e: any) => (
              e.kind === 'meeting'
                ? <MeetingCard key={e.id} e={e} />
                : e.kind === 'lifecycle'
                ? <LifecycleCard key={e.id} e={e} />
                : null
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* Query wrapper */
export default function CalendarPageWrapper() {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <CalendarPage />
    </QueryClientProvider>
  );
}
