import { createRoot } from 'react-dom/client';
import { JunctionBoarding } from '../src/components/JunctionBoarding';
import './junction-boarding-preview.css';
import '../src/pages/junction-boarding.css';

export function BoardingPreview() {
  return <main className="boarding-preview">
    <header className="boarding-header">
      <a className="boarding-brand" href="/#/home" aria-label="Express 1225 home">
        <span className="boarding-seal" aria-hidden="true">1225</span>
        <span><strong>THE CHRISTMAS EXPRESS</strong><small>PASSENGER SERVICE · NO. 1225</small></span>
      </a>
      <span className="boarding-preview-label">Design preview · no progress changes</span>
    </header>
    <JunctionBoarding preview onBoard={() => undefined} />
  </main>;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<BoardingPreview />);
