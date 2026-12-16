import { useEffect, useRef, useState } from 'react';
import { Art } from '../art/Art';
import type { ArtAssetId } from '../art/manifest';
import platformVideo from '../../assets/video/platform-night.mp4?url';
import './platform-video.css';
import './media-reveal.css';

/** Overlaps two muted players so the final second dissolves into the next loop. */
export function PlatformVideo({ playing, onError, src = platformVideo, artId = 'platform-night' }: { playing: boolean; onError: (message: string) => void; src?: string; artId?: ArtAssetId }) {
  const first = useRef<HTMLVideoElement>(null);
  const second = useRef<HTMLVideoElement>(null);
  const active = useRef(0);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [readySource, setReadySource] = useState<string | null>(null);

  useEffect(() => {
    if (!playing || !visible || readySource === src) return;
    const timer = window.setTimeout(() => {
      console.warn('Background video did not become ready in time.');
      onError('The background video is taking too long. Showing the still artwork.');
    }, 15_000);
    return () => window.clearTimeout(timer);
  }, [playing, visible, readySource, src, onError]);

  useEffect(() => {
    const updateVisibility = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    if (!first.current || !second.current) return;
    const videos = [first.current, second.current];
    let cancelled = false;
    let frame = 0;
    let blending = false;
    let ready = false;
    const fail = (error: unknown) => {
      if (cancelled) return;
      console.warn('Background video playback failed:', error);
      videos.forEach((video) => video.pause());
      onError('Video playback could not start. Showing the still artwork.');
    };
    async function startNext(next: HTMLVideoElement) {
      try {
        next.currentTime = 0;
        await next.play();
        if (!cancelled) ready = true;
      } catch (error) { fail(error); }
    }
    function tick() {
      if (cancelled) return;
      const current = videos[active.current];
      const next = videos[1 - active.current];
      const overlap = Math.min(1.2, current.duration / 3);
      const remaining = current.duration - current.currentTime;
      if (Number.isFinite(overlap) && remaining <= overlap && !blending) {
        blending = true;
        void startNext(next);
      }
      if (blending && ready) {
        const mix = Math.min(1, next.currentTime / overlap);
        // The upper layer fades; the lower stays opaque to avoid a dip in brightness.
        videos[1].style.opacity = String(active.current === 0 ? mix : 1 - mix);
        if (mix >= 1) {
          current.pause();
          active.current = 1 - active.current;
          blending = false;
          ready = false;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    videos.forEach((video, index) => {
      video.pause();
      video.style.opacity = index === 0 || active.current === 1 ? '1' : '0';
    });
    if (playing && visible) {
      void videos[active.current].play().catch(fail);
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      videos.forEach((video) => video.pause());
    };
  }, [playing, visible, onError, src]);

  return <div className="boarding-video-background media-reveal" data-ready={!playing || readySource === src}>
    <Art id={artId} mode="fill" eager />
    {[first, second].map((ref, index) => <video key={`${src}-${index}`} ref={ref} src={src} muted playsInline preload={index === 0 && playing && visible ? 'auto' : 'none'} onPlaying={() => setReadySource(src)} onError={() => {
      console.warn('Background video failed to load.');
      onError('The background video is unavailable. Showing the still artwork.');
    }} />)}
  </div>;
}
