
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Calendar, CheckCircle, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { getMeetingsForUser, getEmployeesForUser, getTenantIdForUser } from '@/lib/firestore';
import { Employee, Meeting } from '@/lib/types';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default async function DashboardPage() {
  const tenantId = await getTenantIdForUser();

  let meetings: Meeting[] = [];
  let employees: Employee[] = [];
  let fetchError = !tenantId;

  if (tenantId) {
    try {
      [meetings, employees] = await Promise.all([
        getMeetingsForUser(tenantId),
        getEmployeesForUser(tenantId)
      ]);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
      fetchError = true;
    }
  }
  
  if (fetchError) {
     return (
        <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Server Configuration Error</AlertTitle>
            <AlertDescription>
                <p>Could not connect to the backend data service. This is likely because the `FIREBASE_SERVICE_ACCOUNT` is not set correctly in your environment, or the user does not have a tenant assigned.</p>
                <p className="mt-2">Please ensure you have generated a service account key, pasted the entire JSON content into the `.env` file on a single line, and restarted the application.</p>
            </AlertDescription>
        </Alert>
     )
  }
  
  const getEmployee = (id: string) => employees.find(e => e.id === id);
  
  const upcomingMeetings = meetings
    .filter(m => new Date(m.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const unclaimedMeetings = upcomingMeetings
    .filter(m => !m.claimedBy)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());


  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Dashboard</h1>
        <Button asChild>
          <Link href="/employees/new">New Starter</Link>
        </Button>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming Meetings</TabsTrigger>
          <TabsTrigger value="queue">Unclaimed Queue</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcomingMeetings.map(meeting => {
              const employee = getEmployee(meeting.employeeId);
              if (!employee) return null;
              const employeeName = `${employee.firstName} ${employee.lastName}`;
              return (
                <Card key={meeting.id}>
                  <CardHeader>
                    <CardTitle>{meeting.title}</CardTitle>
                    <CardDescription>Probation meeting for {employeeName}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={employee.avatarUrl} alt={employeeName} />
                        <AvatarFallback>{employee.firstName.charAt(0)}{employee.lastName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span>{employeeName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(meeting.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    </div>
                  </CardContent>
                  <CardFooter>
                    {meeting.claimedBy ? (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        <span>Claimed</span>
                      </div>
                    ) : (
                      <Button variant="outline">Claim Meeting</Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
             {upcomingMeetings.length === 0 && <p className="text-muted-foreground mt-4 col-span-full">No upcoming meetings.</p>}
          </div>
        </TabsContent>
        <TabsContent value="queue">
           <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {unclaimedMeetings.map(meeting => {
              const employee = getEmployee(meeting.employeeId);
              if (!employee) return null;
              const employeeName = `${employee.firstName} ${employee.lastName}`;
              return (
                <Card key={meeting.id}>
                  <CardHeader>
                    <CardTitle>{meeting.title}</CardTitle>
                    <CardDescription>Probation meeting for {employeeName}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                     <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={employee.avatarUrl} alt={employeeName} />
                        <AvatarFallback>{employee.firstName.charAt(0)}{employee.lastName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span>{employeeName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(meeting.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    </div>
                  </CardContent>
                  <CardFooter>
                      <Button>Claim Meeting</Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
          {unclaimedMeetings.length === 0 && <p className="text-muted-foreground mt-4">No unclaimed meetings in the queue.</p>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
