

import { cookies } from 'next/headers';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { mockCoreValues } from '@/lib/data';
import { EmployeeStatus, ROC, Meeting } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Mail, Phone, Calendar, Building, PlusCircle, AlertCircle, Award, Frown, Star, Pencil, CheckCircle, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { GenerateTalkingPointsForm } from '@/components/generate-talking-points-form';
import { getEmployeeById, getROCsForEmployee, getMeetingsForEmployee, getSitesForUser, getTenantIdForUser } from '@/lib/firestore';
import { notFound } from 'next/navigation';
import { AddRocForm } from '@/components/add-roc-form';
import { DeleteRocButton } from '@/components/delete-roc-button';
import { EditEmployeeForm } from '@/components/edit-employee-form';
import { DeleteEmployeeButton } from '@/components/delete-employee-button';

const statusColors: Record<EmployeeStatus, string> = {
  'On Track': 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-300 dark:border-green-700',
  'Concerns': 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700',
  'At Risk': 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700',
  'Passed': 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700',
  'Terminated': 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/50 dark:text-gray-300 dark:border-gray-600',
};

const rocIcons: Record<string, React.ElementType> = {
    'Lateness': AlertCircle,
    'Sickness': Frown,
    'Breach': AlertCircle,
    'Kudos': Award,
    'Family Emergency': Frown,
    'Care of Dependant': Frown,
    'Attempted Contact': AlertCircle,
    'Performance': AlertCircle,
    '30 Day Review': Calendar,
    '60 Day Review': Calendar,
    '90 Day Review': Calendar,
    'Other': AlertCircle,
}

const rocColors: Record<string, string> = {
    'Lateness': 'text-yellow-500 bg-yellow-500',
    'Sickness': 'text-blue-500 bg-blue-500',
    'Breach': 'text-red-500 bg-red-500',
    'Kudos': 'text-green-500 bg-green-500',
    'Family Emergency': 'text-blue-500 bg-blue-500',
    'Care of Dependant': 'text-blue-500 bg-blue-500',
    'Attempted Contact': 'text-yellow-500 bg-yellow-500',
    'Performance': 'text-yellow-500 bg-yellow-500',
    '30 Day Review': 'text-gray-500 bg-gray-500',
    '60 Day Review': 'text-gray-500 bg-gray-500',
    '90 Day Review': 'text-gray-500 bg-gray-500',
    'Other': 'text-gray-500 bg-gray-500',
}

export default async function EmployeeDetailPage({ params }: { params: { id: string } }) {
  const employeeId = params.id;
  
  const tenantId = await getTenantIdForUser();

  if (!tenantId) {
    notFound();
  }

  const [employee, sites, rocs, meetings] = await Promise.all([
    getEmployeeById(tenantId, employeeId),
    getSitesForUser(tenantId),
    getROCsForEmployee(tenantId, employeeId),
    getMeetingsForEmployee(tenantId, employeeId),
  ]);

  if (!employee) {
    notFound();
  }
  
  const site = sites.find(s => s.id === employee.siteId);
  const employeeName = `${employee.firstName} ${employee.lastName}`;
  const sortedRocs = rocs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Dynamically determine employee status
  let currentStatus: EmployeeStatus = 'On Track';
  if (employee.status === 'Passed' || employee.status === 'Terminated') {
      currentStatus = employee.status;
  } else {
      const completedMeetingTypes = new Set(rocs.filter(r => r.meetingCompleted).map(r => r.type));
      const today = new Date();
      let isAtRisk = false;
      for (const meeting of meetings) {
        if (new Date(meeting.date) < today && !completedMeetingTypes.has(meeting.title as any)) {
            isAtRisk = true;
            break; 
        }
      }
      if (isAtRisk) {
          currentStatus = 'At Risk';
      } else {
        const negativeRocTypes = ['Lateness', 'Sickness', 'Breach', 'Performance'];
        const hasConcerns = rocs.some(r => negativeRocTypes.includes(r.type));
        if (hasConcerns) {
            currentStatus = 'Concerns';
        }
      }
  }


  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader className="items-center text-center relative">
             <div className="absolute top-2 right-2">
                <DeleteEmployeeButton employeeId={employee.id} employeeName={employeeName} />
            </div>
            <Avatar className="w-24 h-24 mb-4">
              <AvatarImage src={employee.avatarUrl} alt={employeeName} />
              <AvatarFallback className="text-3xl">{employee.firstName.charAt(0)}{employee.lastName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className='flex items-center gap-2'>
              <CardTitle className="text-2xl font-headline">{employeeName}</CardTitle>
              <EditEmployeeForm employee={employee} sites={sites} />
            </div>
            <Badge variant="outline" className={cn("font-semibold", statusColors[currentStatus])}>{currentStatus}</Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
             <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <span>{employee.email}</span>
            </div>
            <div className="flex items-center gap-3">
              <Building className="w-4 h-4 text-muted-foreground" />
              <span>{site?.name || 'N/A'}</span>
            </div>
             <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span>Started on {new Date(employee.startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Probation Meetings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {meetings.length > 0 ? (
                  meetings.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(meeting => {
                    const completedRoc = rocs.find(r => r.type === meeting.title && r.meetingCompleted);
                    const isOverdue = new Date(meeting.date) < new Date() && !completedRoc;
                    
                    return (
                        <Card key={meeting.id} className="bg-muted/30">
                            <CardHeader className="p-4">
                                <CardTitle className="text-base flex justify-between items-center">
                                    <span>{meeting.title}</span>
                                    {completedRoc ? (
                                        <Badge variant="outline" className={cn(statusColors['Passed'], "text-xs")}>Completed</Badge>
                                    ) : isOverdue ? (
                                        <Badge variant="destructive" className="text-xs">Overdue</Badge>
                                    ) : (
                                        <Badge variant="outline" className="text-xs">Scheduled</Badge>
                                    )}
                                </CardTitle>
                                <CardDescription className="text-xs pt-1">
                                    Due: {new Date(meeting.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                                </CardDescription>
                            </CardHeader>
                            {completedRoc && (
                                <CardContent className="p-4 pt-0 text-sm text-muted-foreground">
                                   <p className="border-l-2 border-border pl-3">{completedRoc.notes}</p>
                                </CardContent>
                            )}
                        </Card>
                    )
                  })
              ) : (
                <p className="text-sm text-center text-muted-foreground py-4">No meetings scheduled.</p>
              )}
            </CardContent>
        </Card>

      </div>
      <div className="lg:col-span-2 space-y-6">
        <GenerateTalkingPointsForm employeeName={employeeName} rocs={rocs} coreValues={mockCoreValues} />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle>Records of Conversation</CardTitle>
                <CardDescription>A timeline of all probation-related events.</CardDescription>
            </div>
            <AddRocForm employeeId={employee.id} />
          </CardHeader>
          <CardContent>
            {rocs.length > 0 ? (
                <div className="relative pl-6">
                  <div className="absolute left-10 top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                  <div className="space-y-8">
                     <div className="flex items-start gap-4">
                        <div className="relative z-10 flex items-center justify-center w-8 h-8 bg-green-500 rounded-full ring-8 ring-background shrink-0 mt-1">
                          <Star className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-grow pt-1">
                          <p className="font-semibold">Probation Started</p>
                          <p className="text-xs text-muted-foreground">{new Date(employee.startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        </div>
                      </div>

                    {sortedRocs.map(roc => {
                        const Icon = rocIcons[roc.type] || AlertCircle;
                        const colorClass = rocColors[roc.type] || 'text-gray-500 bg-gray-500';
                        return (
                           <div key={roc.id} className="flex items-start gap-4 group">
                              <div className={cn("relative z-10 flex items-center justify-center w-8 h-8 rounded-full ring-8 ring-background shrink-0 mt-1", colorClass.replace('text-', 'bg-'))}>
                                <Icon className="w-5 h-5 text-white" />
                              </div>
                              <div className="flex-grow">
                                <div className="flex justify-between items-baseline">
                                  <p className="font-semibold">{roc.type}</p>
                                  <div className="flex items-center gap-1">
                                     <p className="text-xs text-muted-foreground">{new Date(roc.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
                                          <AddRocForm employeeId={employee.id} roc={roc} />
                                          <DeleteRocButton rocId={roc.id} />
                                      </div>
                                  </div>
                                </div>
                                <p className="text-sm text-muted-foreground">{roc.notes}</p>
                              </div>
                            </div>
                        )
                    })}
                  </div>
                </div>
            ) : (
                <div className="text-sm text-center text-muted-foreground py-8">
                    <div className="flex items-center justify-center gap-4">
                        <div className="relative z-10 flex items-center justify-center w-8 h-8 bg-green-500 rounded-full ring-8 ring-background shrink-0 mt-1">
                          <Star className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-grow pt-1 text-left">
                          <p className="font-semibold">Probation Started</p>
                          <p className="text-xs text-muted-foreground">{new Date(employee.startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        </div>
                      </div>
                    <p className="mt-4">No other records of conversation for this employee yet.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
