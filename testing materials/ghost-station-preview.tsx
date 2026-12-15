import { createRoot } from 'react-dom/client';
import { GhostStationInstruments } from '../src/components/GhostStationInstruments';
import '../src/index.css';

export function GhostStationPreview() {
  return <GhostStationInstruments stygian />;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<GhostStationPreview />);
