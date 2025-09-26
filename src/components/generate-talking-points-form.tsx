'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, FileText, Lightbulb } from 'lucide-react';
import { generateTalkingPointsAction } from '@/app/(app)/employees/[id]/actions';
import { CoreValue, ROC } from '@/lib/types';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';

type Props = {
  employeeName: string;
  rocs: ROC[];
  coreValues: CoreValue[];
};

export function GenerateTalkingPointsForm({ employeeName, rocs, coreValues }: Props) {
  const [loading, setLoading] = useState(false);
  const [points, setPoints] = useState<string[]>([]);
  const { toast } = useToast();

  const handleSubmit = async () => {
    setLoading(true);
    setPoints([]);
    try {
      const result = await generateTalkingPointsAction({
        employeeName,
        rocs: rocs.map(r => `${r.type}: ${r.notes}`),
        coreValues: coreValues.map(cv => `${cv.value}: ${cv.description}`),
      });

      if (result && result.talkingPoints) {
        setPoints(result.talkingPoints);
      } else {
        throw new Error('Failed to generate talking points.');
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not generate talking points. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-accent" />
          <span>AI-Assisted Meeting Prep</span>
        </CardTitle>
        <CardDescription>
          Generate talking points for your next meeting based on ROCs and company core values.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {!loading && points.length > 0 && (
          <ul className="space-y-2 list-disc list-inside text-sm">
            {points.map((point, index) => (
              <li key={index}>{point}</li>
            ))}
          </ul>
        )}
        {!loading && points.length === 0 && rocs.length > 0 && (
          <div className="text-sm text-muted-foreground p-4 bg-muted/50 rounded-lg flex items-center gap-3">
             <FileText className="w-5 h-5 shrink-0" />
            <span>This employee has {rocs.length} record(s) of conversation. Generate talking points to prepare for your meeting.</span>
          </div>
        )}
         {!loading && points.length === 0 && rocs.length === 0 && (
          <div className="text-sm text-muted-foreground p-4 bg-muted/50 rounded-lg flex items-center gap-3">
             <FileText className="w-5 h-5 shrink-0" />
            <span>No records of conversation. The AI will generate general points based on core values.</span>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleSubmit} disabled={loading}>
          <Sparkles className="mr-2 h-4 w-4" />
          {loading ? 'Generating...' : 'Generate Talking Points'}
        </Button>
      </CardFooter>
    </Card>
  );
}
