import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Art } from '../art/Art';
import { ART_ASSETS } from '../art/manifest';
import { artIdsWithFiles } from '../art/resolve';
import { ORIGINS } from '../game/origins';
import { SCREENS } from '../game/screens';
import { NetworkMap, ORIGIN_STATIONS, type MapRoute, type MapStation } from '../components/map/NetworkMap';
import { useSettings } from '../settings/settingsContext';
import { DURATION, EASE, GSAP_EASE, STAGGER } from '../theme/motion';
import { FairyLights } from '../components/FairyLights';
import { SceneStage, type SceneBeat } from '../components/SceneStage';
import { SignalLamp, useSignalSequence, type SignalAspect } from '../components/SignalLamp';
import { SnowLayer } from '../components/SnowLayer';
import { SplitFlapBoard } from '../components/SplitFlapBoard';
import { TicketCard } from '../components/TicketCard';
import { JourneyStatusBar } from '../components/JourneyStatusBar';
import { SettingsControls } from '../components/SettingsControls';
import { ReadBudgetPanel } from '../components/ReadBudgetPanel';
import { PageHeading } from '../components/PageHeading';
import { JourneyHeader } from '../components/layout/JourneyHeader';

const SWATCHES = [
  { name: 'night-950', className: 'bg-night-950' },
  { name: 'night-900', className: 'bg-night-900' },
  { name: 'night-700', className: 'bg-night-700' },
  { name: 'rail', className: 'bg-rail' },
  { name: 'rail-bright', className: 'bg-rail-bright' },
  { name: 'gold', className: 'bg-gold' },
  { name: 'gold-soft', className: 'bg-gold-soft' },
  { name: 'signal', className: 'bg-signal' },
  { name: 'parchment', className: 'bg-parchment' },
  { name: 'brass', className: 'bg-brass' },
  { name: 'steel', className: 'bg-steel' },
];

const BOARD_MESSAGES: readonly (readonly string[])[] = [
  ['PLATFORM  4', 'DEP  21:15'],
  ['APPROACH  EAST', 'SIGNAL  GREEN'],
  ['COACH  X-7', 'STATUS  LOCKED'],
  ['ROUTE', 'DIVERTED'],
];

const DEMO_BEATS: readonly SceneBeat[] = [
  { id: 'clock', kicker: 'Platform 1 · 23:59', text: 'The station clock has stopped.' },
  { id: 'board', tone: 'system', text: 'Christmas Express 1225 · Reservations missing' },
  { id: 'call', tone: 'announcement', text: 'Yaatrigan kripya dhyaan dein…' },
];

/** Demo routes between the origin cities, restored one at a time. */
const DEMO_ROUTES: ReadonlyArray<{ id: string; from: string; to: string; bend: number }> = [
  { id: 'goa-mumbai', from: 'goa', to: 'mumbai', bend: 0.1 },
  { id: 'mumbai-hyderabad', from: 'mumbai', to: 'hyderabad', bend: -0.1 },
  { id: 'hyderabad-kolkata', from: 'hyderabad', to: 'kolkata', bend: 0.12 },
  { id: 'jaipur-mumbai', from: 'jaipur', to: 'mumbai', bend: -0.12 },
  { id: 'jaipur-kolkata', from: 'jaipur', to: 'kolkata', bend: 0.14 },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-gold/10 py-10">
      <h2 className="mb-6 font-board text-xs uppercase tracking-[0.35em] text-gold-soft">{title}</h2>
      {children}
    </section>
  );
}

/** Development-only showcase of tokens and animated primitives. */
export function StyleGuidePage() {
  const { reducedMotion, audioEnabled, motionPreference } = useSettings();
  const [boardIndex, setBoardIndex] = useState(0);
  const [signalRun, setSignalRun] = useState(0);
  const [manualAspect, setManualAspect] = useState<SignalAspect | null>(null);
  const sequenceAspect = useSignalSequence(signalRun);
  const [ticketKey, setTicketKey] = useState(0);
  const [sceneKey, setSceneKey] = useState(0);
  const [sceneDone, setSceneDone] = useState(false);
  const aspect = manualAspect ?? sequenceAspect;
  const [routeStep, setRouteStep] = useState(0);
  const mapRoutes: MapRoute[] = DEMO_ROUTES.map((route, index) => ({ ...route, state: index < routeStep ? 'lit' : 'dim' }));
  const litStations = new Set(mapRoutes.filter((route) => route.state === 'lit').flatMap((route) => [route.from, route.to]));
  const mapStations: MapStation[] = ORIGIN_STATIONS.map((station) => ({ ...station, state: litStations.has(station.id) ? 'lit' : 'dim' }));

  return (
    <div className="mx-auto max-w-page px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-6 pb-6">
        <div>
          <p className="font-board text-xs uppercase tracking-[0.4em] text-gold-soft/80">Development only</p>
          <h1 className="mt-2 font-display text-5xl font-semibold">Style guide</h1>
          <p className="mt-2 text-sm text-parchment/60">
            Motion: {reducedMotion ? 'reduced' : 'full'} ({motionPreference}) · Sound: {audioEnabled ? 'on' : 'off'}
          </p>
        </div>
        <SettingsControls />
      </header>

      <Section title="Colours">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {SWATCHES.map((swatch) => (
            <li key={swatch.name} className="overflow-hidden rounded-lg border border-parchment/10">
              <span className={`block h-16 ${swatch.className}`} />
              <span className="block px-3 py-2 font-board text-xs text-parchment/70">{swatch.name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography">
        <p className="font-display text-6xl font-semibold">The Christmas Express</p>
        <p className="mt-3 font-display text-3xl italic text-gold-soft">Yaatrigan kripya dhyaan dein…</p>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-parchment/80">
          Headings and body copy use Nunito. Station labels and codes use JetBrains Mono.
          Every team begins somewhere different. No team ever holds the complete route.
        </p>
        <p className="mt-3 font-board text-sm uppercase tracking-[0.3em] text-signal-glow">20:47:08 Manual route request</p>
      </Section>

      <Section title="Shared journey UI">
        <p className="mb-6 max-w-2xl text-sm text-parchment/70">
          Reuse JourneyHeader for passenger navigation and PageHeading for standard page titles.
          Journey tokens, primary actions and dark hint cards live in src/theme/journey.css;
          live embedded puzzles receive the same stylesheet and fonts. Keep serif typography for recovered documents.
        </p>
        <div className="rounded-xl border border-gold/20 bg-night-950/80">
          <JourneyHeader />
          <div className="space-y-5 p-6">
            <PageHeading kicker="Passenger service">One continuous journey</PageHeading>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn-primary">Continue journey</button>
              <button type="button" className="btn-ghost">Secondary action</button>
              <button type="button" className="btn-primary" disabled>Transmitting…</button>
            </div>
            <div className="hint-section max-w-md">
              <p className="hint-section-label"><span aria-hidden="true">✦</span> Hints</p>
              <p className="hint-section-note">Hint presentation is shared across React and embedded puzzles.</p>
              <ol className="hint-section-list"><li>Compare the marks on the recovered ticket.</li></ol>
              <button type="button" className="hint-section-button" disabled>No more hints for this step</button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Motion tokens">
        <dl className="grid gap-x-8 gap-y-2 font-board text-xs text-parchment/70 sm:grid-cols-2">
          {Object.entries(DURATION).map(([name, value]) => (
            <div key={name} className="flex justify-between border-b border-parchment/5 py-1">
              <dt>duration.{name}</dt>
              <dd>{value}s</dd>
            </div>
          ))}
          {Object.entries(EASE).map(([name, value]) => (
            <div key={name} className="flex justify-between border-b border-parchment/5 py-1">
              <dt>ease.{name}</dt>
              <dd>cubic-bezier({value.join(', ')})</dd>
            </div>
          ))}
          {Object.entries(GSAP_EASE).map(([name, value]) => (
            <div key={name} className="flex justify-between border-b border-parchment/5 py-1">
              <dt>gsap.{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          {Object.entries(STAGGER).map(([name, value]) => (
            <div key={name} className="flex justify-between border-b border-parchment/5 py-1">
              <dt>stagger.{name}</dt>
              <dd>{value}s</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Split-flap board">
        <div className="board-panel inline-block max-w-full p-6">
          <SplitFlapBoard label="Departure board demo" rows={BOARD_MESSAGES[boardIndex]} columns={14} size="lg" startBlank />
        </div>
        <div className="mt-4">
          <button type="button" className="btn-ghost" onClick={() => setBoardIndex((index) => (index + 1) % BOARD_MESSAGES.length)}>
            Next message
          </button>
        </div>
      </Section>

      <Section title="Signal lamp">
        <div className="flex flex-wrap items-end gap-10">
          <SignalLamp aspect={aspect} size="lg" />
          <SignalLamp aspect="red" size="sm" />
          <SignalLamp aspect="yellow" size="sm" />
          <SignalLamp aspect="green" size="sm" />
          <SignalLamp aspect="off" size="sm" />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={() => { setManualAspect(null); setSignalRun((run) => run + 1); }}>
            Run RED → YELLOW → GREEN
          </button>
          {(['red', 'yellow', 'green', 'off'] as const).map((value) => (
            <button key={value} type="button" className="btn-ghost" onClick={() => setManualAspect(value)}>
              {value}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Ticket">
        <TicketCard
          key={ticketKey}
          animate={ticketKey > 0}
          teamName="PLACEHOLDER Team"
          origin="Hyderabad"
          coach="B2"
          seat="47"
          ticketNumber="1225-0407"
          routeColour={{ name: 'Amber', swatchClass: 'bg-gold' }}
          punches={[4, 9]}
          stamp="Christmas Express · Boarded"
        />
        <button type="button" className="btn-ghost mt-6" onClick={() => setTicketKey((key) => key + 1)}>
          Replay reveal
        </button>
      </Section>

      <Section title="Fairy lights and snow">
        <div className="relative h-56 overflow-hidden rounded-xl border border-gold/10 bg-night-950">
          <FairyLights />
          <SnowLayer density="gentle" />
          <p className="absolute inset-x-0 bottom-6 text-center font-display text-2xl italic text-parchment/80">Platform canopy at night</p>
        </div>
      </Section>

      <Section title="Cinematic scene">
        {sceneKey > 0 && !sceneDone ? (
          <div className="relative overflow-hidden rounded-xl border border-gold/10">
            <SceneStage
              key={sceneKey}
              label="Demo scene"
              beats={DEMO_BEATS}
              onComplete={() => setSceneDone(true)}
              backdrop={
                <>
                  <div className="absolute inset-0 bg-night-950" />
                  <FairyLights />
                  <SnowLayer />
                </>
              }
              className="min-h-[32rem]"
            />
          </div>
        ) : (
          <button type="button" className="btn-primary" onClick={() => { setSceneDone(false); setSceneKey((key) => key + 1); }}>
            {sceneDone ? 'Replay scene' : 'Play scene'}
          </button>
        )}
      </Section>

      <Section title="Journey bar">
        <JourneyStatusBar current="junction" />
      </Section>

      <Section title="Art placeholders">
        <p className="mb-6 max-w-2xl text-sm text-parchment/70">
          Every image in the manifest has a coded placeholder with the same aspect ratio. Add a file to <code className="font-board">assets/art/</code> and
          its card switches to the real image. {artIdsWithFiles().length} of {ART_ASSETS.length} have real art.
        </p>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ART_ASSETS.map((asset) => (
            <li key={asset.id} className="rounded-xl border border-parchment/10 bg-night-950/60 p-3">
              <div className={asset.transparent ? 'bg-[repeating-conic-gradient(#1a2645_0%_25%,#111a31_0%_50%)] bg-[length:1rem_1rem]' : ''}>
                <Art id={asset.id} fit={asset.kind === 'object' ? 'contain' : 'cover'} sizes="(min-width: 64rem) 30vw, 90vw" />
              </div>
              <p className="mt-3 font-board text-[0.6875rem] uppercase tracking-widest text-gold-soft">{asset.id}</p>
              <p className="text-sm text-parchment/80">{asset.title}</p>
              <p className="font-board text-[0.625rem] tracking-widest text-parchment/45">
                {asset.width} × {asset.height}
                {asset.transparent ? ' · transparent' : ''}
                {asset.tileable ? ' · seamless' : ''}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Network map and route lines">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
          <div className="rounded-xl border border-gold/10 bg-night-950 p-4">
            <NetworkMap stations={mapStations} routes={mapRoutes} label="Demo railway network" />
          </div>
          <div>
            <p className="max-w-md text-sm text-parchment/70">
              Routes can be hidden, dim (not yet restored) or lit. Lit routes draw themselves in the origin colour with a travelling pulse.
              Reduced motion shows them already drawn.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={() => setRouteStep((step) => Math.min(step + 1, DEMO_ROUTES.length))}>
                Restore next route
              </button>
              <button type="button" className="btn-ghost" onClick={() => setRouteStep(DEMO_ROUTES.length)}>
                Restore all
              </button>
              <button type="button" className="btn-ghost" onClick={() => setRouteStep(0)}>
                Reset
              </button>
            </div>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {ORIGINS.map((origin) => (
                <li key={origin.id} className="flex items-center gap-3 text-sm text-parchment/80">
                  <span aria-hidden="true" className={`h-3 w-3 rounded-full ring-1 ring-parchment/30 ${origin.colour.swatchClass}`} />
                  {origin.name}
                  <span className="font-board text-[0.625rem] uppercase tracking-widest text-parchment/45">{origin.colour.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section title="Read budget">
        <ReadBudgetPanel className="max-w-xl" />
      </Section>

      <Section title="Screens">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <li>
            <Link to="/" className="text-gold-soft underline underline-offset-4">
              0 · Landing
            </Link>
          </li>
          {SCREENS.map((screen) => (
            <li key={screen.id}>
              <Link to={screen.path} className="text-gold-soft underline underline-offset-4">
                {screen.number} · {screen.title}
              </Link>
              <span className="ml-2 font-board text-[0.625rem] uppercase text-steel">{screen.layout}</span>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
