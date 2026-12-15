import { createRoot } from 'react-dom/client';
import { BombaySwitchboard } from '../src/components/BombaySwitchboard';
import '../src/index.css';

createRoot(document.getElementById('root')!).render(<BombaySwitchboard preview onUnlock={() => {}} />);
