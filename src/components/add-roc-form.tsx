'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { format } from 'date-fns';
import { AlertCircle, PlusCircle, Trash2, Pencil } from 'lucide-react';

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
import { Textarea } from '@/components/ui/textarea';
import { createRocAction, updateRocAction, RocFormState } from '@/app/(app)/employees/[id]/actions';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useToast } from '@/hooks/use-toast';
import { ROC, RocType, SicknessSubtype, ContactMethod, MeetingOutcome } from '@/lib/types';
import { Switch } from './ui/switch';

function SubmitButton({ isUpdate }: { isUpdate: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? 'Saving...' : (isUpdate ? 'Save Changes' : 'Save ROC')}
    </Button>
  );
}

const rocTypes: { value: RocType; label: string }[] = [
    { value: 'Kudos', label: 'Kudos' },
    { value: 'Performance', label: 'Performance/Conduct' },
    { value: 'Lateness', label: 'Lateness' },
    { value: 'Sickness', label: 'Sickness' },
    { value: 'Breach', label: 'Breach of Policy' },
    { value: 'Attempted Contact', label: 'Attempted Contact' },
    { value: 'Family Emergency', label: 'Family Emergency' },
    { value: 'Care of Dependant', label: 'Care of Dependant' },
    { value: '30 Day Review', label: '30 Day Review' },
    { value: '60 Day Review', label: '60 Day Review' },
    { value: '90 Day Review', label: '90 Day Review' },
    { value: 'Other', label: 'Other' },
]

const sicknessSubtypes: SicknessSubtype[] = ['Cold/Flu', 'Stomach Bug', 'Injury', 'Mental Health', 'Other'];
const contactMethods: ContactMethod[] = ['Phone Call', 'Email', 'Text Message', 'Teams Message'];
const meetingOutcomes: MeetingOutcome[] = ['Pass', 'Extend', 'Terminate'];
const meetingTypes: RocType[] = ['30 Day Review', '60 Day Review', '90 Day Review'];

type AddRocFormProps = {
  employeeId: string;
  roc?: ROC;
};

export function AddRocForm({ employeeId, roc }: AddRocFormProps) {
  const isUpdate = !!roc;
  const [open, setOpen] = useState(false);

  const [selectedType, setSelectedType] = useState<RocType | ''>(roc?.type || '');
  const [selectedOutcome, setSelectedOutcome] = useState<MeetingOutcome | ''>(roc?.meetingOutcome || '');
  const [contactAttempts, setContactAttempts] = useState(roc?.contactAttempts || []);

  const { toast } = useToast();

  const initialState: RocFormState = { message: '', errors: {} };
  const [state, formAction] = useActionState(isUpdate ? updateRocAction : createRocAction, initialState);

  const handleAddAttempt = () => {
    setContactAttempts([...contactAttempts, { method: 'Phone Call', timestamp: new Date().toISOString() }]);
  };

  const handleRemoveAttempt = (index: number) => {
    setContactAttempts(contactAttempts.filter((_, i) => i !== index));
  };

  const handleAttemptChange = (index: number, field: 'method' | 'timestamp', value: string) => {
    const newAttempts = [...contactAttempts];
    newAttempts[index] = {...newAttempts[index], [field]: value};
    setContactAttempts(newAttempts);
  }

  const availableMeetingOutcomes = useMemo(() => {
    if (selectedType === '30 Day Review' || selectedType === '60 Day Review') {
      return []; // No outcomes for 30/60 day reviews, just log notes
    }
    // For 90 Day review, allow all outcomes
    if (selectedType === '90 Day Review') {
        return meetingOutcomes;
    }
    return [];
  }, [selectedType]);

  useEffect(() => {
    if (state?.message) {
      const isSuccess = state.message.includes('successfully');
      if (isSuccess) {
        setOpen(false);
        // Don't reset form on successful update, just close.
        if (!isUpdate) {
            setSelectedType('');
            setSelectedOutcome('');
            setContactAttempts([]);
        }
      }
      toast({
        variant: isSuccess ? 'default' : 'destructive',
        title: isSuccess ? 'Success' : 'Error',
        description: state.message,
      });

    }
  }, [state, toast, isUpdate]);

  const dialogTrigger = isUpdate ? (
    <Button variant="ghost" size="icon" className="h-7 w-7">
        <Pencil className="w-4 h-4 text-blue-500" />
        <span className="sr-only">Edit ROC</span>
    </Button>
  ) : (
    <Button size="sm">
      <PlusCircle className="mr-2 h-4 w-4" />
      Add ROC
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {dialogTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isUpdate ? 'Edit' : 'Add'} Record of Conversation</DialogTitle>
          <DialogDescription>
            {isUpdate ? 'Modify the details for this event.' : "Log a new event for this employee. Click save when you're done."}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
          <input type="hidden" name="employeeId" value={employeeId} />
          {isUpdate && <input type="hidden" name="rocId" value={roc.id} />}
          <input type="hidden" name="contactAttempts" value={JSON.stringify(contactAttempts)} />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Type of Record</Label>
              <Select name="type" defaultValue={roc?.type} onValueChange={(v) => {
                setSelectedType(v as RocType);
                setSelectedOutcome(''); // Reset outcome when type changes
              }}>
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select a type" />
                </SelectTrigger>
                <SelectContent>
                  {rocTypes.map(rt => <SelectItem key={rt.value} value={rt.value}>{rt.label}</SelectItem>)}
                </SelectContent>
              </Select>
              {state.errors?.type && <p className="text-sm font-medium text-destructive">{state.errors.type}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date of Event</Label>
              <Input
                id="date"
                name="date"
                type="date"
                defaultValue={roc ? format(new Date(roc.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')}
              />
              {state.errors?.date && <p className="text-sm font-medium text-destructive">{state.errors.date}</p>}
            </div>
          </div>

          {selectedType === 'Lateness' && (
             <div className="space-y-2">
                <Label htmlFor="minutesLate">Minutes Late</Label>
                <Input id="minutesLate" name="minutesLate" type="number" placeholder="e.g., 15" defaultValue={roc?.minutesLate}/>
             </div>
          )}

          {selectedType === 'Sickness' && (
            <div className="space-y-4 p-4 border rounded-md">
                <h4 className="font-medium">Sickness Details</h4>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="sicknessSubtype">Reason</Label>
                        <Select name="sicknessSubtype" defaultValue={roc?.sicknessSubtype}>
                            <SelectTrigger id="sicknessSubtype">
                                <SelectValue placeholder="Select a reason" />
                            </SelectTrigger>
                            <SelectContent>
                               {sicknessSubtypes.map(st => <SelectItem key={st} value={st}>{st}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="flex items-center space-x-2 pt-6">
                        <Switch id="sentHome" name="sentHome" defaultChecked={roc?.sentHome}/>
                        <Label htmlFor="sentHome">Sent home part-way through shift?</Label>
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="sickness-attachment">Upload Doctor's Note (Optional)</Label>
                    <Input id="sickness-attachment" name="attachment" type="file"/>
                </div>
            </div>
          )}

          {selectedType === 'Attempted Contact' && (
             <div className="space-y-4 p-4 border rounded-md">
                <div className="flex justify-between items-center">
                    <h4 className="font-medium">Contact Attempts</h4>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddAttempt}>Add Attempt</Button>
                </div>
                 {contactAttempts.map((attempt, index) => (
                    <div key={index} className="grid grid-cols-3 gap-2 items-center">
                         <Select value={attempt.method} onValueChange={(v) => handleAttemptChange(index, 'method', v as ContactMethod)}>
                            <SelectTrigger>
                                <SelectValue/>
                            </SelectTrigger>
                            <SelectContent>
                                {contactMethods.map(cm => <SelectItem key={cm} value={cm}>{cm}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Input type="datetime-local" value={format(new Date(attempt.timestamp), "yyyy-MM-dd'T'HH:mm")} onChange={(e) => handleAttemptChange(index, 'timestamp', e.target.value)} />
                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveAttempt(index)}><Trash2 className="w-4 h-4 text-destructive"/></Button>
                    </div>
                 ))}
             </div>
          )}

           {(selectedType === 'Breach' || selectedType === 'Other') && (
                 <div className="space-y-2">
                    <Label htmlFor="attachment">Upload Attachment (Optional)</Label>
                    <Input id="attachment" name="attachment" type="file"/>
                </div>
           )}

            {selectedType && meetingTypes.includes(selectedType) && availableMeetingOutcomes.length > 0 && (
                 <div className="space-y-2 p-4 border rounded-md">
                    <Label htmlFor="meetingOutcome">Meeting Outcome</Label>
                    <Select name="meetingOutcome" defaultValue={roc?.meetingOutcome} onValueChange={(v) => setSelectedOutcome(v as MeetingOutcome)}>
                        <SelectTrigger id="meetingOutcome">
                            <SelectValue placeholder="Select an outcome" />
                        </SelectTrigger>
                        <SelectContent>
                            {availableMeetingOutcomes.map(mo => <SelectItem key={mo} value={mo}>{mo}</SelectItem>)}
                        </SelectContent>
                    </Select>
                 </div>
            )}
            
            {selectedOutcome === 'Extend' && (
                <div className="space-y-2 p-4 border rounded-md bg-muted/50">
                    <Label htmlFor="extensionDays">Extend Probation For (Days)</Label>
                    <Input id="extensionDays" name="extensionDays" type="number" placeholder="e.g., 90" defaultValue={roc?.extensionDays} />
                    {state.errors?.extensionDays && <p className="text-sm font-medium text-destructive">{state.errors.extensionDays}</p>}
                </div>
            )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Add detailed notes about the event..."
              className="min-h-[100px]"
              defaultValue={roc?.notes}
            />
            {state.errors?.notes && <p className="text-sm font-medium text-destructive">{state.errors.notes}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <SubmitButton isUpdate={isUpdate} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
