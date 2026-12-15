import { createRoot } from 'react-dom/client';
import { VideoTrailer } from '../src/components/trailer/VideoTrailer';
import './trailer-video-preview.css';

export { TRAILER_CLIPS } from '../src/components/trailer/VideoTrailer';

export function TrailerVideoPreview() {
  return <VideoTrailer preview />;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<TrailerVideoPreview />);
