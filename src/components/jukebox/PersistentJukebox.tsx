import { useLocation } from 'react-router-dom';
import { screenForPath } from '../../game/screens';
import { Jukebox } from './Jukebox';
import { useJukebox } from '../../audio/JukeboxProvider';

/**
 * Mounted once, above the page routes, so the jukebox is the same element on every
 * screen: its open panel and playback never reset when the player navigates.
 * Public and cinematic screens get the freestanding cabinet; game screens and the
 * organizer view get the compact floating dock, including on Home.
 */
export function PersistentJukebox() {
  const { pathname } = useLocation();
  const { trailerActive, instrumentActive } = useJukebox();
  const layout = screenForPath(pathname)?.layout;
  const home = pathname === '/home';
  const showCabinet = !home && (pathname === '/' || layout === 'public' || layout === 'cinematic');
  return <div hidden={trailerActive || instrumentActive}><Jukebox variant={showCabinet ? 'auto' : 'dock'} /></div>;
}
