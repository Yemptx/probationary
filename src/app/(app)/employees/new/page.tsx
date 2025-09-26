
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFormStatus } from 'react-dom';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { CalendarIcon, AlertCircle } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getSitesForUser } from '@/lib/firestore';
import { Site } from '@/lib/types';
import { createEmployeeAction, FormState } from './actions';
import { useToast } from '@/hooks/use-toast';

const NewEmployeeSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  siteId: z.string().min(1, 'Please select a work site'),
  startDate: z.date({ required_error: 'Start date is required' }),
});

type NewEmployeeFormValues = z.infer<typeof NewEmployeeSchema>;

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending}>
            {pending ? 'Creating...' : 'Create Employee & Plan'}
        </Button>
    )
}

export default function NewEmployeePage() {
  const [sites, setSites] = useState<Site[]>([]);
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<NewEmployeeFormValues>({
    resolver: zodResolver(NewEmployeeSchema),
    defaultValues: {
        firstName: '',
        lastName: '',
        email: '',
        siteId: '',
        startDate: new Date(),
    }
  });

  useEffect(() => {
    const sitesParam = searchParams.get('sites');
    if (sitesParam) {
        try {
            setSites(JSON.parse(sitesParam));
        } catch (e) {
            console.error("Failed to parse sites from URL", e);
        }
    }
  }, [searchParams]);

  const onSubmit = async (data: NewEmployeeFormValues) => {
    setIsSubmitting(true);
    setFormError(null);

    const formData = new FormData();
    formData.append('firstName', data.firstName);
    formData.append('lastName', data.lastName);
    formData.append('email', data.email);
    formData.append('siteId', data.siteId);
    formData.append('startDate', format(data.startDate, 'yyyy-MM-dd'));

    const result = await createEmployeeAction({ message: '', errors: {} }, formData);

    if (result.errors) {
        // This part is tricky because react-hook-form already handles field errors.
        // We'll show a generic message if server-side validation fails.
        const errorMessages = Object.values(result.errors).flat().join(' ');
        setFormError(result.message || 'Validation failed. Please check the fields.');
        toast({
            variant: 'destructive',
            title: 'Error',
            description: errorMessages || 'Please correct the errors and try again.',
        })
    } else if (result.message.includes('error')) {
        setFormError(result.message);
    }
    // Success is handled by the redirect in the action, so no need for a success toast here.
    setIsSubmitting(false);
  }

  return (
    <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight mb-6 font-headline">New Starter Wizard</h1>
        
        <form onSubmit={form.handleSubmit(onSubmit)}>
            <Card>
                <CardHeader>
                    <CardTitle>Employee Details</CardTitle>
                    <CardDescription>Enter the details for the new employee to begin their probation plan.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {formError && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Server Error</AlertTitle>
                            <AlertDescription>{formError}</AlertDescription>
                        </Alert>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="firstName">First Name</Label>
                            <Input id="firstName" placeholder="e.g., Alex" {...form.register('firstName')} />
                             {form.formState.errors?.firstName && <p className="text-sm font-medium text-destructive">{form.formState.errors.firstName.message}</p>}
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="lastName">Last Name</Label>
                            <Input id="lastName" placeholder="e.g., Johnson" {...form.register('lastName')} />
                             {form.formState.errors?.lastName && <p className="text-sm font-medium text-destructive">{form.formState.errors.lastName.message}</p>}
                        </div>
                    </div>

                     <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input id="email" type="email" placeholder="e.g., alex.j@example.com" {...form.register('email')} />
                         {form.formState.errors?.email && <p className="text-sm font-medium text-destructive">{form.formState.errors.email.message}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <Label htmlFor="siteId">Work Site</Label>
                             <Select onValueChange={(value) => form.setValue('siteId', value)} defaultValue={form.getValues('siteId')}>
                                <SelectTrigger id="siteId">
                                    <SelectValue placeholder="Select a site" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sites.map(site => (
                                        <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {form.formState.errors?.siteId && <p className="text-sm font-medium text-destructive">{form.formState.errors.siteId.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="startDate">Start Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !form.watch('startDate') && "text-muted-foreground"
                                    )}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {form.watch('startDate') ? format(form.watch('startDate'), "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                    mode="single"
                                    selected={form.watch('startDate')}
                                    onSelect={(date) => form.setValue('startDate', date || new Date())}
                                    initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            {form.formState.errors?.startDate && <p className="text-sm font-medium text-destructive">{form.formState.errors.startDate.message}</p>}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                      <Button variant="outline" type="button" asChild><Link href="/employees">Cancel</Link></Button>
                       <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Creating...' : 'Create Employee & Plan'}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </form>
    </div>
  );
}

    