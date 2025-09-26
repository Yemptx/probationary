

import { cookies } from 'next/headers';
import Link from 'next/link';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getEmployeesForUser, getSitesForUser, getTenantIdForUser, getMeetingsForUser, getROCsForUser } from '@/lib/firestore';
import { Employee, EmployeeStatus, Site, Meeting, ROC } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { EmployeeTableActions } from '@/components/employee-table-actions';

const statusColors: Record<EmployeeStatus, string> = {
  'On Track': 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-300 dark:border-green-700',
  'Concerns': 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700',
  'At Risk': 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700',
  'Passed': 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700',
  'Terminated': 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/50 dark:text-gray-300 dark:border-gray-600',
};


export default async function EmployeesPage() {
  const cookieStore = await cookies(); // ✅
  const sessionCookie = cookieStore.get('__session')?.value;
  const tenantId = await getTenantIdForUser(sessionCookie);
  
  if (!tenantId) {
    return (
      <Alert variant="destructive" className="mb-4">
         <AlertCircle className="h-4 w-4" />
         <AlertTitle>Configuration Error</AlertTitle>
         <AlertDescription>
             Could not determine user's tenant. This may be due to a server configuration issue or a problem with cross-domain cookies in an iframe.
         </AlertDescription>
     </Alert>
     );
  }

  const [employees, sites, meetings, rocs] = await Promise.all([
    getEmployeesForUser(tenantId),
    getSitesForUser(tenantId),
    getMeetingsForUser(tenantId),
    getROCsForUser(tenantId),
  ]);

  const siteMap = new Map(sites.map((s: Site) => [s.id, s.name]));

  // Group meetings and ROCs by employee for efficient lookup
  const meetingsByEmployee = new Map<string, Meeting[]>();
  meetings.forEach(m => {
    if (!meetingsByEmployee.has(m.employeeId)) meetingsByEmployee.set(m.employeeId, []);
    meetingsByEmployee.get(m.employeeId)!.push(m);
  });

  const rocsByEmployee = new Map<string, ROC[]>();
  rocs.forEach(r => {
    if (!rocsByEmployee.has(r.employeeId)) rocsByEmployee.set(r.employeeId, []);
    rocsByEmployee.get(r.employeeId)!.push(r);
  });

  const getEmployeeStatus = (employee: Employee): EmployeeStatus => {
    // If status is already terminal, return it
    if (employee.status === 'Passed' || employee.status === 'Terminated') {
      return employee.status;
    }

    const employeeMeetings = meetingsByEmployee.get(employee.id) || [];
    const employeeRocs = rocsByEmployee.get(employee.id) || [];
    const completedMeetingTypes = new Set(employeeRocs.filter(r => r.meetingCompleted).map(r => r.type));
    const today = new Date();
    
    let isAtRisk = false;
    for (const meeting of employeeMeetings) {
        if (new Date(meeting.date) < today && !completedMeetingTypes.has(meeting.title as any)) {
            isAtRisk = true;
            break; 
        }
    }
    
    if (isAtRisk) return 'At Risk';

    // Simple logic for 'Concerns': if there are any negative ROCs
    const negativeRocTypes = ['Lateness', 'Sickness', 'Breach', 'Performance'];
    const hasConcerns = employeeRocs.some(r => negativeRocTypes.includes(r.type));
    if (hasConcerns) return 'Concerns';
    
    return 'On Track';
  }

  const employeesWithDetails = employees.map((e: Employee) => ({
    ...e,
    siteName: siteMap.get(e.siteId) || 'N/A',
    status: getEmployeeStatus(e),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl font-bold tracking-tight font-headline">
          Employees
        </h1>
        <Button asChild>
          <Link href={{
            pathname: "/employees/new",
            query: { sites: JSON.stringify(sites) },
          }}>New Starter</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Employees</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employeesWithDetails.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No employees found.
                  </TableCell>
                </TableRow>
              )}
              {employeesWithDetails.map((employee) => {
                const employeeName = `${employee.firstName} ${employee.lastName}`;
                return (
                  <TableRow key={employee.id}>
                    <TableCell>
                      <Link
                        href={`/employees/${employee.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <Avatar>
                          <AvatarImage src={employee.avatarUrl} />
                          <AvatarFallback>
                            {employee.firstName?.charAt(0)}
                            {employee.lastName?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="font-medium group-hover:underline">
                            {employeeName}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {employee.email}
                          </span>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell>{employee.siteName}</TableCell>
                    <TableCell>
                      {employee.startDate
                        ? new Date(employee.startDate).toLocaleDateString(
                            'en-GB',
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            }
                          )
                        : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          'font-semibold',
                          employee.status ? statusColors[employee.status] : ''
                        )}
                      >
                        {employee.status || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <EmployeeTableActions employee={employee} sites={sites} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
