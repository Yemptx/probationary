'use server';

/**
 * @fileOverview Generates relevant meeting talking points based on an employee's ROCs and core value alignment.
 *
 * - generateMeetingTalkingPoints - A function that generates meeting talking points.
 * - GenerateMeetingTalkingPointsInput - The input type for the generateMeetingTalkingPoints function.
 * - GenerateMeetingTalkingPointsOutput - The return type for the generateMeetingTalkingPoints function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateMeetingTalkingPointsInputSchema = z.object({
  employeeName: z.string().describe('The name of the employee.'),
  rocs: z.array(z.string()).describe('A list of Records of Conversation (ROCs) related to the employee.'),
  coreValues: z.array(z.string()).describe('A list of the company core values.'),
});
export type GenerateMeetingTalkingPointsInput = z.infer<typeof GenerateMeetingTalkingPointsInputSchema>;

const GenerateMeetingTalkingPointsOutputSchema = z.object({
  talkingPoints: z.array(z.string()).describe('A list of talking points for the meeting.'),
});
export type GenerateMeetingTalkingPointsOutput = z.infer<typeof GenerateMeetingTalkingPointsOutputSchema>;

export async function generateMeetingTalkingPoints(
  input: GenerateMeetingTalkingPointsInput
): Promise<GenerateMeetingTalkingPointsOutput> {
  return generateMeetingTalkingPointsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateMeetingTalkingPointsPrompt',
  input: {schema: GenerateMeetingTalkingPointsInputSchema},
  output: {schema: GenerateMeetingTalkingPointsOutputSchema},
  prompt: `You are an AI assistant helping a manager prepare for a probation meeting with an employee.

  The employee's name is: {{{employeeName}}}.

  Here are the Records of Conversation (ROCs) related to the employee:
  {{#each rocs}}
  - {{{this}}}
  {{/each}}

  Here are the company's core values:
  {{#each coreValues}}
  - {{{this}}}
  {{/each}}

  Generate a list of talking points for the meeting, focusing on addressing any issues raised in the ROCs and aligning the employee's behavior with the company's core values. The talking points should be structured as concise, actionable bullets.
  `,
});

const generateMeetingTalkingPointsFlow = ai.defineFlow(
  {
    name: 'generateMeetingTalkingPointsFlow',
    inputSchema: GenerateMeetingTalkingPointsInputSchema,
    outputSchema: GenerateMeetingTalkingPointsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
