
import { Site, CoreValue } from './types';

// This file contains data that is truly static or used for seeding.
// Dynamic data like employees and meetings are fetched from Firestore.

export const mockSites: Site[] = [
  { id: 'site-1', name: 'Head Office' },
  { id: 'site-2', name: 'West-side Warehouse' },
  { id: 'site-3', name: 'East-side Branch' },
];

export const mockCoreValues: CoreValue[] = [
    {id: 'cv-1', value: 'Customer Obsession', description: 'We start with the customer and work backwards.'},
    {id: 'cv-2', value: 'Ownership', description: 'We act on behalf of the entire company, beyond just our own team.'},
    {id: 'cv-3', value: 'Invent and Simplify', description: 'We expect and require innovation and invention from our teams and always find ways to simplify.'},
    {id: 'cv-4', value: 'Deliver Results', description: 'We focus on the key inputs for our business and deliver them with the right quality and in a timely fashion.'},
];
