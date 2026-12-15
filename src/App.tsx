import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SCREENS, type ScreenLayout } from './game/screens';
import { SettingsProvider } from './settings/SettingsProvider';
import { JukeboxProvider } from './audio/JukeboxProvider';
import { AdminLayout, BareLayout, GameLayout, NightBackdrop } from './components/layout/Layouts';
import { LandingPage } from './pages/LandingPage';
import { PlaceholderScreen } from './pages/PlaceholderScreen';
import { LoginPage } from './pages/LoginPage';
import { GateOutlet } from './components/GateOutlet';
import { GameProvider } from './game/GameProvider';
import { AmbienceHost } from './audio/AmbienceHost';
import { PersistentJukebox } from './components/jukebox/PersistentJukebox';
import { RouteVeilProvider } from './components/transition/RouteVeil';
import { RouteLoadBoundary } from './components/RouteLoadBoundary';

const WaitingPage = lazy(() => import('./pages/WaitingPage').then(module => ({ default: module.WaitingPage })));
const ProloguePage = lazy(() => import('./pages/ProloguePage').then(module => ({ default: module.ProloguePage })));
const EnvelopePage = lazy(() => import('./pages/EnvelopePage').then(module => ({ default: module.EnvelopePage })));
const TicketPage = lazy(() => import('./pages/TicketPage').then(module => ({ default: module.TicketPage })));
const OriginPage = lazy(() => import('./pages/OriginPage').then(module => ({ default: module.OriginPage })));
const OriginTravelPage = lazy(() => import('./pages/OriginTravelPage').then(module => ({ default: module.OriginTravelPage })));
const JunctionArrivalsPage = lazy(() => import('./pages/JunctionArrivalsPage').then(module => ({ default: module.JunctionArrivalsPage })));
const JunctionPage = lazy(() => import('./pages/JunctionPage').then(module => ({ default: module.JunctionPage })));
const TrainPage = lazy(() => import('./pages/TrainPage').then(module => ({ default: module.TrainPage })));
const RouteManifestPage = lazy(() => import('./pages/RouteManifestPage').then(module => ({ default: module.RouteManifestPage })));
const CoachX7Page = lazy(() => import('./pages/CoachX7Page').then(module => ({ default: module.CoachX7Page })));
const BombayPage = lazy(() => import('./pages/BombayPage').then(module => ({ default: module.BombayPage })));
const LuggagePage = lazy(() => import('./pages/LuggagePage').then(module => ({ default: module.LuggagePage })));
const GhostStationPage = lazy(() => import('./pages/GhostStationPage').then(module => ({ default: module.GhostStationPage })));
const GhostRevealPage = lazy(() => import('./pages/GhostRevealPage').then(module => ({ default: module.GhostRevealPage })));
const OverridePage = lazy(() => import('./pages/OverridePage').then(module => ({ default: module.OverridePage })));
const LastTicketPage = lazy(() => import('./pages/LastTicketPage').then(module => ({ default: module.LastTicketPage })));
const DeadmansBrakePage = lazy(() => import('./pages/DeadmansBrakePage').then(module => ({ default: module.DeadmansBrakePage })));
const FinalePage = lazy(() => import('./pages/FinalePage').then(module => ({ default: module.FinalePage })));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then(module => ({ default: module.ResultsPage })));
const TrailerReplayPage = lazy(() => import('./pages/TrailerReplayPage').then(module => ({ default: module.TrailerReplayPage })));
const HomePage = lazy(() => import('./pages/HomePage').then(module => ({ default: module.HomePage })));

const StyleGuidePage = import.meta.env.DEV
  ? lazy(() => import('./pages/StyleGuidePage').then((module) => ({ default: module.StyleGuidePage })))
  : null;

function PageLoading() {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center">
      <NightBackdrop />
      <span className="font-board text-xs uppercase tracking-[0.3em] text-parchment/60">Arriving…</span>
    </div>
  );
}

/** Screens that have a real page and are routed explicitly below. */
const BUILT_SCREENS: ReadonlySet<string> = new Set([
  'login',
  'home',
  'prologue',
  'envelope',
  'ticket',
  'origin',
  'origin-travel',
  'junction-arrivals',
  'junction',
  'train',
  'route-manifest',
  'coach-x7',
  'bombay',
  'luggage',
  'ghost-station',
  'ghost-reveal',
  'redemption',
  'override',
  'network',
  'last-ticket',
  'deadmans-brake',
  'finale',
  'results',
]);

function screenRoutes(layouts: readonly ScreenLayout[]) {
  return SCREENS.filter((screen) => layouts.includes(screen.layout) && !BUILT_SCREENS.has(screen.id)).map((screen) => (
    <Route key={screen.id} path={screen.path} element={<PlaceholderScreen screen={screen} />} />
  ));
}

/** Hash routing so deep links and refreshes work on GitHub Pages without rewrites. */
export function AppRoutes() {
  const { pathname } = useLocation();
  return (
    <RouteLoadBoundary pathname={pathname}>
      <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/trailer" element={<TrailerReplayPage />} />
        <Route element={<BareLayout />}>
          <Route path="/waiting" element={<WaitingPage />} />
        </Route>
        {/* Everything below needs the right team in the right place; the guard redirects otherwise. */}
        <Route element={<GateOutlet />}>
          <Route path="/home" element={<HomePage />} />
          <Route element={<BareLayout />}>
            <Route path="/prologue" element={<ProloguePage />} />
            <Route path="/envelope" element={<EnvelopePage />} />
            <Route path="/origin/travel" element={<OriginTravelPage />} />
            <Route path="/ghost-station/reveal" element={<GhostRevealPage />} />
            <Route path="/finale" element={<FinalePage />} />
            {screenRoutes(['public', 'cinematic'])}
          </Route>
          <Route element={<GameLayout />}>
            <Route path="/ticket" element={<TicketPage />} />
            <Route path="/origin" element={<OriginPage />} />
            <Route path="/junction/arrivals" element={<JunctionArrivalsPage />} />
            <Route path="/junction" element={<JunctionPage />} />
            <Route path="/train" element={<TrainPage />} />
            <Route path="/train/manifest" element={<RouteManifestPage />} />
            <Route path="/train/x7" element={<CoachX7Page />} />
            <Route path="/train/bombay" element={<BombayPage />} />
            <Route path="/train/luggage" element={<LuggagePage />} />
            <Route path="/ghost-station" element={<GhostStationPage />} />
            <Route path="/override" element={<OverridePage />} />
            <Route path="/redemption" element={<Navigate to="/override" replace />} />
            <Route path="/network" element={<Navigate to="/override" replace />} />
            <Route path="/last-ticket" element={<LastTicketPage />} />
            <Route path="/deadmans-brake" element={<DeadmansBrakePage />} />
            <Route path="/results" element={<ResultsPage />} />
            {screenRoutes(['game'])}
          </Route>
          <Route element={<AdminLayout />}>{screenRoutes(['admin'])}</Route>
        </Route>
        {StyleGuidePage && <Route path="/style-guide" element={<StyleGuidePage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </RouteLoadBoundary>
  );
}

/**
 * The pages plus everything that must outlive a page change: the ambience loop and the jukebox
 * are mounted here once, so they keep playing and keep their state on every screen.
 */
export function AppShell() {
  return (
    <>
      <AmbienceHost />
      <RouteVeilProvider>
        <AppRoutes />
      </RouteVeilProvider>
      <PersistentJukebox />
    </>
  );
}

export function App() {
  return (
    <SettingsProvider>
      <JukeboxProvider>
        <GameProvider>
          <HashRouter>
            <AppShell />
          </HashRouter>
        </GameProvider>
      </JukeboxProvider>
    </SettingsProvider>
  );
}
