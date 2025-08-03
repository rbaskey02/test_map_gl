// intelligent-data-refresh.ts
'use server';

/**
 * @fileOverview An AI agent that intelligently manages and updates data in polygons by identifying values that significantly alter averages, enhancing application responsiveness.
 *
 * - updateDataAverages - A function that updates data averages based on new values, focusing on significant changes.
 * - UpdateDataAveragesInput - The input type for the updateDataAverages function.
 * - UpdateDataAveragesOutput - The return type for the updateDataAverages function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const UpdateDataAveragesInputSchema = z.object({
  polygonId: z.string().describe('The unique identifier of the polygon.'),
  currentData: z.array(z.number()).describe('The current data values in the polygon.'),
  newData: z.array(z.number()).describe('The new data values to consider for updating averages.'),
  threshold: z.number().describe('The threshold for significant change to trigger an update.'),
});

export type UpdateDataAveragesInput = z.infer<typeof UpdateDataAveragesInputSchema>;

const UpdateDataAveragesOutputSchema = z.object({
  updatedData: z.array(z.number()).describe('The updated data values after intelligent averaging.'),
  significantChanges: z.boolean().describe('Indicates if significant changes were detected and data was updated.'),
});

export type UpdateDataAveragesOutput = z.infer<typeof UpdateDataAveragesOutputSchema>;

export async function updateDataAverages(input: UpdateDataAveragesInput): Promise<UpdateDataAveragesOutput> {
  return updateDataAveragesFlow(input);
}

const updateDataAveragesPrompt = ai.definePrompt({
  name: 'updateDataAveragesPrompt',
  input: {schema: UpdateDataAveragesInputSchema},
  output: {schema: UpdateDataAveragesOutputSchema},
  prompt: `You are an AI assistant designed to optimize data updates for interactive maps. Given the current data, new data, and a significance threshold, determine which new values, if any, will significantly alter the average data value within a polygon.

  Only include values that exceed the defined threshold to minimize unnecessary updates and improve performance.

  Current Data: {{{currentData}}}
  New Data: {{{newData}}}
  Significance Threshold: {{{threshold}}}
  Polygon ID: {{{polygonId}}}

  Consider the statistical impact of each new data point on the overall average. If a new data point skews the average beyond the threshold, include it. Otherwise, exclude it to maintain data integrity and efficiency. Respond with the updated data set and a boolean indicating if significant changes were made.

  Ensure that your calculations are accurate and that the response is formatted correctly according to the output schema.
  `,
});

const updateDataAveragesFlow = ai.defineFlow(
  {
    name: 'updateDataAveragesFlow',
    inputSchema: UpdateDataAveragesInputSchema,
    outputSchema: UpdateDataAveragesOutputSchema,
  },
  async input => {
    const {output} = await updateDataAveragesPrompt(input);
    return output!;
  }
);
