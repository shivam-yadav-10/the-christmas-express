import { createRoot } from 'react-dom/client';
import { ART_VIDEOS, ArtVideoBackground } from '../src/components/ArtVideoBackground';
import './video-background.css';

export const PREVIEW_VIDEOS = ART_VIDEOS;
type VideoArt = keyof typeof PREVIEW_VIDEOS;

export const PreviewVideoBackground = ArtVideoBackground;

const scene = document.querySelector<HTMLElement>('.scene[data-video-art]');
if (scene) {
  const artId = scene.dataset.videoArt;
  if (!artId || !Object.hasOwn(PREVIEW_VIDEOS, artId)) throw new Error('Preview video artwork is not configured.');
  scene.removeAttribute('aria-hidden');
  createRoot(scene).render(<PreviewVideoBackground artId={artId as VideoArt} />);
}
