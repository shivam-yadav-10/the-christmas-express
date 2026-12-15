import { EmbeddedPuzzle } from '../components/puzzle/EmbeddedPuzzle';
import background from '../../assets/video/last-ticket-background.mp4?url';

const loadDocument = () => import('../../testing materials/last-ticket-preview.html?raw').then((module) => module.default);
const BACKDROP = { src: background, artId: 'coach-x7' } as const;

/**
 * Brutal Challenge 2, The Last Ticket: four rooms (the airlock loop, sonar in the dark, the three
 * silhouettes and the dead signal). Clearing the fourth room reveals the code word, which is sent
 * for the team automatically.
 */
export function LastTicketPage() {
  return <EmbeddedPuzzle step="last-ticket" title="The Last Ticket" loadDocument={loadDocument} backdrop={BACKDROP} />;
}