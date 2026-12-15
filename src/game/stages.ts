/** The journey stages in story order (spec §2). Task 3 adds gating on top of this list. */
export type StageId =
  | 'prologue'
  | 'origin'
  | 'junction'
  | 'vanishing'
  | 'bombay'
  | 'missing-coach'
  | 'ghost-station'
  | 'network'
  | 'last-ticket'
  | 'deadmans-brake'
  | 'finale';

export interface StageDefinition {
  id: StageId;
  /** Short station label shown on the journey bar. */
  short: string;
  title: string;
}

export const STAGES: readonly StageDefinition[] = [
  { id: 'prologue', short: 'P', title: 'The Boarding Call' },
  { id: 'origin', short: '1', title: 'The Five Departures' },
  { id: 'junction', short: '2', title: 'The Junction' },
  { id: 'vanishing', short: '3', title: 'The Vanishing Destination' },
  { id: 'bombay', short: '4', title: 'The Bombay Diversion' },
  { id: 'missing-coach', short: '5', title: 'The Missing Coach' },
  { id: 'ghost-station', short: '6', title: 'The Ghost Station' },
  { id: 'network', short: 'B1', title: 'The Great Indian Railway Network' },
  { id: 'last-ticket', short: 'B2', title: 'The Last Ticket' },
  { id: 'deadmans-brake', short: 'F', title: "The Deadman's Brake" },
  { id: 'finale', short: 'GTCI', title: 'Arrival at GTCI' },
];

export function stageById(id: StageId): StageDefinition {
  const stage = STAGES.find((candidate) => candidate.id === id);
  if (!stage) throw new Error(`Unknown stage: ${id}`);
  return stage;
}
