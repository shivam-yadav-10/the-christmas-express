import { createRoot } from 'react-dom/client';
import { PreviewVideoBackground } from './video-background';
import { JunctionConsole } from '../src/components/JunctionConsole';
import '../src/pages/passenger-lights.css';
import './junction-preview.css';
import '../src/pages/junction-console.css';

const root = document.getElementById('root');
if (!root) throw new Error('Junction preview root is missing.');
createRoot(root).render(<>
  <div className="cabin-art"><PreviewVideoBackground artId="junction-station" /></div><div className="cabin-shade" aria-hidden="true" />
  <header className="preview-header"><a href="/#/home" className="brand"><span className="seal" aria-hidden="true">1225</span><span>THE CHRISTMAS EXPRESS<small>PASSENGER SERVICE / NO. 1225</small></span></a><span className="preview-tag">Interactive mockup / not the live puzzle</span></header>
  <main><JunctionConsole placeName="Hyderabad" letter="E" preview onSubmit={() => undefined} /></main>
</>);
