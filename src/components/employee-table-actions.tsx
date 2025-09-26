
'use client';

import { Button } from '@/components/ui/button';
import { Employee, Site } from '@/lib/types';
import { EditEmployeeForm } from './edit-employee-form';
import { DeleteEmployeeButton } from './delete-employee-button';
import Link from 'next/link';

type EmployeeTableActionsProps = {
  employee: Employee;
  sites: Site[];
};

export function EmployeeTableActions({ employee, sites }: EmployeeTableActionsProps) {
  return (
    <div className="flex items-center justify-end gap-2">
      <Button asChild variant="outline" size="sm">
        <Link href={`/employees/${employee.id}`}>View</Link>
      </Button>
      <EditEmployeeForm employee={employee} sites={sites} />
      <DeleteEmployeeButton employeeId={employee.id} employeeName={`${employee.firstName} ${employee.lastName}`} />
    </div>
  );
}
