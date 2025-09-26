
export type Role = 'SUPERADMIN' | 'ORG_ADMIN' | 'SITE_ADMIN' | 'MANAGER';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: Role;
  tenantId: string;
  siteIds: string[];
}

export type Company = {
    id: string;
    name: string;
    branding: {
        logoUrl?: string;
        primaryColor?: string;
        accentColor?: string;
    };
    settings: {
        smsEnabled?: boolean;
        workingDays?: number[];
        timezone?: string;
        meetingIntervals?: number[];
    };
}

export type Site = {
  id: string;
  name: string;
  address?: string;
};

export type EmployeeStatus = 'On Track' | 'Concerns' | 'At Risk' | 'Passed' | 'Terminated';

export type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string;
  siteId: string;
  startDate: string;
  status: EmployeeStatus;
};

export type RocType =
  | 'Lateness'
  | 'Sickness'
  | 'Breach'
  | 'Kudos'
  | 'Family Emergency'
  | 'Care of Dependant'
  | 'Attempted Contact'
  | 'Performance'
  | '30 Day Review'
  | '60 Day Review'
  | '90 Day Review'
  | 'Other';

export type SicknessSubtype = 'Cold/Flu' | 'Stomach Bug' | 'Injury' | 'Mental Health' | 'Other';

export type ContactMethod = 'Phone Call' | 'Email' | 'Text Message' | 'Teams Message';

export type MeetingOutcome = 'Pass' | 'Extend' | 'Terminate';

export type AttemptedContact = {
    method: ContactMethod;
    timestamp: string;
}

export type ROC = {
  id: string;
  employeeId: string;
  date: string;
  type: RocType;
  notes: string;
  attachmentUrl?: string;

  // Dynamic fields
  minutesLate?: number;
  sicknessSubtype?: SicknessSubtype;
  sentHome?: boolean;
  contactAttempts?: AttemptedContact[];
  meetingOutcome?: MeetingOutcome;
  meetingCompleted?: boolean;
  extensionDays?: number;
};


export type Meeting = {
  id:string;
  employeeId: string;
  title: string;
  date: string;
  claimedBy?: string;
};

export type CoreValue = {
  id: string;
  value: string;
  description: string;
};


// Calendar-specific types
export type CalendarEventStatus = "completed" | "overdue" | "upcoming" | "info" | "draft";

type BaseCalendarEvent = {
  id: string;
  date: string; // ISO
  person: Employee;
  status: CalendarEventStatus;
  siteId?: string;
};

export type MeetingCalendarEvent = BaseCalendarEvent & {
  kind: "meeting";
  title: string;
  meeting: Meeting;
};

export type RocCalendarEvent = BaseCalendarEvent & {
  kind: "roc";
  title: string;
  roc: ROC;
};

export type LifecycleCalendarEvent = BaseCalendarEvent & {
  kind: "lifecycle";
  milestone: "start" | "end" | "extension";
  title: string;
};

export type CalendarEvent =
  | MeetingCalendarEvent
  | RocCalendarEvent
  | LifecycleCalendarEvent;
