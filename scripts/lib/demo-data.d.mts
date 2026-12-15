import type { DocumentData, Timestamp } from 'firebase/firestore';

export interface DemoTeam {
  key: string;
  id: string;
  name: string;
  number: number;
  origin: 'hyderabad' | 'mumbai' | 'kolkata' | 'jaipur' | 'goa';
  proof: string;
  ticketClue: 'reception' | 'printers' | 'pantry' | 'cafeteria' | 'water';
}

export const DEMO_TEAMS: DemoTeam[];
export const GHOST_TEAM_ID: string;
export function demoTicket(team: DemoTeam): { number: string; coach: string; seat: string; routeColour: string };
export function buildDemoDocuments(options: {
  timestamp: (millis: number) => Timestamp;
  ticketCodes: Record<string, string>;
  now?: number;
}): Promise<Array<{ path: string; data: DocumentData }>>;
