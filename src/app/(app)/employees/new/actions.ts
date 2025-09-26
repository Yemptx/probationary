
'use server';

import { z } from 'zod';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getTenantIdForUser, createEmployeeAndMeetings } from '@/lib/firestore';

const NewEmployeeSchema = z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Invalid email address'),
    siteId: z.string().min(1, 'Please select a work site'),
    startDate: z.string().min(1, 'Start date is required'),
});

export type FormState = {
    message: string;
    errors?: {
        firstName?: string[];
        lastName?: string[];
        email?: string[];
        siteId?: string[];
        startDate?: string[];
    }
}

export async function createEmployeeAction(prevState: FormState, formData: FormData): Promise<FormState> {
    const sessionCookie = (await cookies()).get('__session')?.value; // ✅
    const tenantId = await getTenantIdForUser(sessionCookie);

    if (!tenantId) {
        return {
            message: 'Authentication error. Please sign in again.',
        }
    }
    
    const validatedFields = NewEmployeeSchema.safeParse({
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        siteId: formData.get('siteId'),
        startDate: formData.get('startDate'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Validation failed. Please check the fields.',
            errors: validatedFields.error.flatten().fieldErrors,
        }
    }
    
    try {
        const { employee } = await createEmployeeAndMeetings(tenantId, validatedFields.data);
        console.log(`Employee ${employee.id} created successfully.`);
    } catch (error) {
        console.error('Failed to create employee:', error);
        return {
            message: 'An unexpected error occurred on the server.'
        }
    }
    
    revalidatePath('/employees');
    redirect('/employees');
}
