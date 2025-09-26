
'use server';


import {
  generateMeetingTalkingPoints,
  GenerateMeetingTalkingPointsInput,
  GenerateMeetingTalkingPointsOutput,
} from '@/ai/flows/generate-meeting-talking-points';
import { z } from 'zod';
import { getTenantIdForUser, extendProbation } from '@/lib/firestore';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/firebase-admin';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function generateTalkingPointsAction(
  input: GenerateMeetingTalkingPointsInput
): Promise<GenerateMeetingTalkingPointsOutput | null> {
  try {
    const output = await generateMeetingTalkingPoints(input);
    return output;
  } catch (error) {
    console.error('Error generating talking points:', error);
    // In a real app, you might want to handle this error more gracefully
    return null;
  }
}

const ContactAttemptSchema = z.object({
    method: z.string(),
    timestamp: z.string(),
});

const RocSchema = z
  .object({
    rocId: z.string().optional(), // For updates
    employeeId: z.string().min(1),
    type: z.enum([
      'Lateness',
      'Sickness',
      'Breach',
      'Kudos',
      'Family Emergency',
      'Care of Dependant',
      'Attempted Contact',
      'Performance',
      '30 Day Review',
      '60 Day Review',
      '90 Day Review',
      'Other',
    ]),
    date: z.coerce.date({ required_error: 'Date is required' }),
    notes: z.string().min(1, 'Notes are required').trim(),

    minutesLate: z.preprocess(
      (v) => (v === '' || v === undefined ? undefined : v),
      z.coerce.number().int().nonnegative().optional()
    ),

    sicknessSubtype: z.enum(['Cold/Flu', 'Stomach Bug', 'Injury', 'Mental Health', 'Other']).optional(),

    sentHome: z
      .union([z.literal('on'), z.boolean()])
      .optional()
      .transform((v) => v === 'on' || v === true),

    contactAttempts: z
      .preprocess((v) => {
        if (v === undefined || v === null || v === '' || (typeof v === 'string' && v.trim() === '')) return undefined;
        if (Array.isArray(v)) return v; 
        if (typeof v === 'string') {
          try {
            const parsed = JSON.parse(v);
            return parsed;
          } catch {
            return z.NEVER; 
          }
        }
        return z.NEVER;
      }, z.array(ContactAttemptSchema).optional()),

    meetingOutcome: z.enum(['Pass', 'Extend', 'Terminate']).optional(),

    extensionDays: z.preprocess(
      (v) => (v === '' || v === undefined ? undefined : v),
      z.coerce.number().int().positive().optional()
    ),
  })
  .superRefine((data, ctx) => {
    if (data.meetingOutcome === 'Extend' && !data.extensionDays) {
      ctx.addIssue({
        path: ['extensionDays'],
        code: z.ZodIssueCode.custom,
        message: 'Extension days are required when extending a probation.',
      });
    }
  })
  .transform((data) => {
    const meetingCompleted = ['30 Day Review', '60 Day Review', '90 Day Review'].includes(data.type);

    const out: Record<string, any> = {
      employeeId: data.employeeId,
      type: data.type,
      date: data.date,
      notes: data.notes,
      meetingCompleted,
    };
    
    if (data.rocId) out.rocId = data.rocId; // Keep for update action
    if (typeof data.minutesLate === 'number') out.minutesLate = data.minutesLate;
    if (data.sicknessSubtype) out.sicknessSubtype = data.sicknessSubtype;
    if (data.sentHome === true) out.sentHome = true;
    if (data.meetingOutcome) out.meetingOutcome = data.meetingOutcome;
    if (typeof data.extensionDays === 'number') out.extensionDays = data.extensionDays;
    if (data.contactAttempts && data.contactAttempts.length > 0) out.contactAttempts = data.contactAttempts;
    
    // Remove any keys with undefined values
    for (const key in out) {
        if (out[key] === undefined) {
            delete out[key];
        }
    }

    return out;
  });


export type RocFormState = {
    message: string;
    errors?: {
        [key: string]: string[] | undefined;
    }
}

async function rocAction(isUpdate: boolean, prevState: RocFormState, formData: FormData): Promise<RocFormState> {
  const cookieStore = await cookies();          // ✅
  const sessionCookie = cookieStore.get('__session')?.value; // ✅
  
    const tenantId = await getTenantIdForUser(sessionCookie);

    if (!tenantId) {
        return { message: 'Authentication Error: Could not determine tenant.' };
    }

    const validated = RocSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validated.success) {
        const flat = validated.error.flatten();
        console.error('ROC validation failed:', flat);
        return {
        message: 'Validation failed.',
        errors: flat.fieldErrors,
        };
    }

    const { rocId, ...payload } = validated.data;

    try {
        const db = adminDb;
        if (!db) throw new Error('Firestore admin is not initialized.');

        if (isUpdate) {
            if (!rocId) return { message: 'Error: ROC ID is missing for update.' };
            await db.doc(`tenants/${tenantId}/rocs/${rocId}`).update(payload);
        } else {
            await db.collection(`tenants/${tenantId}/rocs`).add(payload);
        }
        
        // If probation is extended, create new meetings
        if (payload.meetingOutcome === 'Extend' && typeof payload.extensionDays === 'number') {
            await extendProbation(tenantId, payload.employeeId, payload.extensionDays, payload.date);
            revalidatePath('/dashboard'); // revalidate dashboard to show new meetings
        }

    } catch (error: any) {
        console.error(`Failed to ${isUpdate ? 'update' : 'create'} ROC:`, {
            name: error?.name,
            code: error?.code,
            message: error?.message,
            stack: error?.stack
        });
        return { message: `Server Error: Failed to ${isUpdate ? 'update' : 'create'} ROC.` };
    }

    revalidatePath(`/employees/${validated.data.employeeId}`);
    return { message: `ROC ${isUpdate ? 'updated' : 'created'} successfully.` };
}


export async function createRocAction(prevState: RocFormState, formData: FormData): Promise<RocFormState> {
    return rocAction(false, prevState, formData);
}

export async function updateRocAction(prevState: RocFormState, formData: FormData): Promise<RocFormState> {
    return rocAction(true, prevState, formData);
}


export async function deleteRocAction(rocId: string): Promise<{ success: boolean; message: string; }> {
    const cookieStore = cookies();
    const sessionCookie = (await cookies()).get('__session')?.value; // ✅

    const tenantId = await getTenantIdForUser(sessionCookie);

    if (!tenantId) {
        return { success: false, message: 'Authentication Error: Could not determine tenant.' };
    }
    if (!rocId) {
        return { success: false, message: 'Invalid ROC ID provided.' };
    }

    try {
        const db = adminDb;
        if (!db) throw new Error('Firestore admin is not initialized.');

        // Before deleting, find the employeeId for revalidation
        const rocDoc = await db.doc(`tenants/${tenantId}/rocs/${rocId}`).get();
        const employeeId = rocDoc.data()?.employeeId;

        await db.doc(`tenants/${tenantId}/rocs/${rocId}`).delete();
        
        if (employeeId) {
            revalidatePath(`/employees/${employeeId}`);
        } else {
            revalidatePath('/employees');
        }


        return { success: true, message: 'ROC deleted successfully.' };

    } catch (error: any) {
        console.error('Failed to delete ROC:', {
            name: error?.name,
            code: error?.code,
            message: error?.message,
        });
        return { success: false, message: 'Server Error: Failed to delete ROC.' };
    }
}


const UpdateEmployeeSchema = z.object({
    employeeId: z.string().min(1),
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Invalid email address'),
    siteId: z.string().min(1, 'Please select a work site'),
});

export type UpdateEmployeeFormState = {
    message: string;
    errors?: {
        [key: string]: string[] | undefined;
    }
}

export async function updateEmployeeAction(prevState: UpdateEmployeeFormState, formData: FormData): Promise<UpdateEmployeeFormState> {
  const sessionCookie = (await cookies()).get('__session')?.value; // ✅

    const tenantId = await getTenantIdForUser(sessionCookie);

    if (!tenantId) {
        return { message: 'Authentication Error: Could not determine tenant.' };
    }

    const validated = UpdateEmployeeSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validated.success) {
        return {
            message: 'Validation failed.',
            errors: validated.error.flatten().fieldErrors,
        };
    }
    
    const { employeeId, ...payload } = validated.data;

    try {
        const db = adminDb;
        if (!db) throw new Error('Firestore admin is not initialized.');
        await db.doc(`tenants/${tenantId}/employees/${employeeId}`).update(payload);
    } catch (error) {
        console.error('Failed to update employee:', error);
        return { message: 'Server Error: Failed to update employee details.' };
    }

    revalidatePath(`/employees/${employeeId}`);
    revalidatePath('/employees');
    return { message: 'Employee updated successfully.' };
}


export async function deleteEmployeeAction(employeeId: string) {
      
    const sessionCookie = (await cookies()).get('__session')?.value; // ✅

    const tenantId = await getTenantIdForUser(sessionCookie);

    if (!tenantId) {
        // This should be handled by the component, which can show a toast.
        // Returning an object allows the client to handle the error message.
        return { success: false, message: 'Authentication Error: Could not determine tenant.' };
    }
     if (!employeeId) {
        return { success: false, message: 'Invalid Employee ID provided.' };
    }

    try {
        const db = adminDb;
        if (!db) throw new Error('Firestore admin is not initialized.');
        await db.doc(`tenants/${tenantId}/employees/${employeeId}`).delete();
        // In a real app, you might want to also delete related ROCs and Meetings in a batch or a Cloud Function.
    } catch (error) {
        console.error('Failed to delete employee:', error);
        return { success: false, message: 'Server Error: Failed to delete employee.' };
    }

    revalidatePath('/employees');
    redirect('/employees');
}
