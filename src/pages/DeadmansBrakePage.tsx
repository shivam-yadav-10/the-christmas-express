import { EmbeddedPuzzle } from '../components/puzzle/EmbeddedPuzzle';
import background from '../../assets/video/deadmans-braker-background.mp4?url';

const loadDocument = () => import('../../testing materials/deadmans-brake-preview.html?raw').then((module) => module.default);
const BACKDROP = { src: background, artId: 'coach-x7' } as const;

/**
 * The finale, the Deadman's Brake: the Guard's manual, the brake governor and the deadman's hold.
 * Stopping the van reveals the code word, which is sent for the team automatically.
 */
export function DeadmansBrakePage() {
  return <EmbeddedPuzzle step="deadmans-brake" title="The Deadman's Brake" loadDocument={loadDocument} backdrop={BACKDROP} />;
}