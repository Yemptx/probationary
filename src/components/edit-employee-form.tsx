
'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { updateEmployeeAction, UpdateEmployeeFormState } from '@/app/(app)/employees/[id]/actions';
import { useToast } from '@/hooks/use-toast';
import { Employee, Site } from '@/lib/types';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Saving...' : 'Save Changes'}
    </Button>
  );
}

type EditEmployeeFormProps = {
  employee: Employee;
  sites: Site[];
};

export function EditEmployeeForm({ employee, sites }: EditEmployeeFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const initialState: UpdateEmployeeFormState = { message: '', errors: {} };
  const [state, formAction] = useActionState(updateEmployeeAction, initialState);

  useEffect(() => {
    if (state?.message) {
      const isSuccess = state.message.includes('successfully');
      if (isSuccess) {
        setOpen(false);
      }
      toast({
        variant: isSuccess ? 'default' : 'destructive',
        title: isSuccess ? 'Success' : 'Error',
        description: state.message,
      });
    }
  }, [state, toast]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9">
          <Pencil className="w-4 h-4 text-blue-500" />
          <span className="sr-only">Edit Employee</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Employee Details</DialogTitle>
          <DialogDescription>
            Update the information for {employee.firstName} {employee.lastName}.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="employeeId" value={employee.id} />
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" name="firstName" defaultValue={employee.firstName} />
              {state.errors?.firstName && <p className="text-sm font-medium text-destructive">{state.errors.firstName}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" name="lastName" defaultValue={employee.lastName} />
              {state.errors?.lastName && <p className="text-sm font-medium text-destructive">{state.errors.lastName}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" defaultValue={employee.email} />
            {state.errors?.email && <p className="text-sm font-medium text-destructive">{state.errors.email}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="siteId">Work Site</Label>
            <Select name="siteId" defaultValue={employee.siteId}>
                <SelectTrigger id="siteId">
                    <SelectValue placeholder="Select a site" />
                </SelectTrigger>
                <SelectContent>
                    {sites.map(site => (
                        <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {state.errors?.siteId && <p className="text-sm font-medium text-destructive">{state.errors.siteId}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
