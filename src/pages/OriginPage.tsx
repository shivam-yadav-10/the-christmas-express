import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { AnswerForm } from '../components/puzzle/AnswerForm';
import { HintSection } from '../components/puzzle/HintSection';
import { useGame } from '../game/gameContext';
import { nextPathFor } from '../game/gating';
import { hintsForOrigin } from '../game/hints';
import type { OriginId } from '../game/origins';
import { originById } from '../game/origins';
import { useReducedMotion } from '../settings/settingsContext';
import { beatHoldSeconds, DURATION, GSAP_EASE } from '../theme/motion';
import { GoaPuzzle, JaipurPuzzle, KolkataPuzzle, MumbaiPuzzle, type OriginInteractionProps } from './OriginInteractions';
import { HyderabadPuzzle } from './HyderabadPuzzle';
import { useRouteVeil } from '../components/transition/RouteVeil';

function OriginWords({ text }: { text: string }) {
  const words = text.split(' ');
  return words.map((word, index) => <span key={index}><span className="origin-intro-word">{word}</span>{index < words.length - 1 ? ' ' : ''}</span>);
}

function alignOriginWords(page: HTMLElement) {
  const words = [...page.querySelectorAll<HTMLElement>('.origin-intro-word')];
  const previous = words.map((word) => word.getBoundingClientRect());
  page.dataset.entrance = 'docking';
  const current = words.map((word) => word.getBoundingClientRect());
  words.forEach((word, index) => gsap.set(word, { x: previous[index].left - current[index].left, y: previous[index].top - current[index].top }));
}

function startOriginTimeline(page: HTMLElement, summary: string, restoreScroll: () => void) {
  const intro = page.querySelector<HTMLElement>('.origin-intro')!;
  const columns = page.querySelector<HTMLElement>('.origin-columns')!;
  return gsap.timeline({ id: 'origin-entrance' })
    .set('.origin-columns, .origin-caption, .origin-chapter', { opacity: 0 })
    .to({}, { duration: DURATION.scene })
    .addLabel('headline')
    .fromTo('.origin-intro h1', { opacity: 0 }, { opacity: 1, duration: DURATION.scene * 3, ease: GSAP_EASE.atmospheric })
    .to({}, { duration: DURATION.scene })
    .addLabel('subtitle')
    .fromTo('.origin-summary', { opacity: 0 }, { opacity: 1, duration: DURATION.scene * 3, ease: GSAP_EASE.atmospheric })
    .addLabel('hold')
    .to({}, { duration: Math.max(DURATION.scene * 5, beatHoldSeconds(summary)) })
    .addLabel('docking')
    .call(() => alignOriginWords(page))
    .to(intro, { x: 0, y: 0, duration: DURATION.scene * 3.5, ease: GSAP_EASE.atmospheric })
    .to('.origin-intro-word', { x: 0, y: 0, duration: DURATION.scene * 3.5, ease: GSAP_EASE.atmospheric }, '<')
    .to({}, { duration: DURATION.scene })
    .set('.origin-chapter', { visibility: 'visible' })
    .addLabel('revealing')
    .call(() => { page.dataset.entrance = 'revealing'; columns.inert = false; columns.setAttribute('aria-hidden', 'false'); restoreScroll(); })
    .to('.origin-columns, .origin-caption, .origin-chapter', { opacity: 1, duration: DURATION.scene * 5, ease: GSAP_EASE.atmospheric })
    .addLabel('ready')
    .call(() => { page.dataset.entrance = 'ready'; });
}

function useOriginEntrance(summary: string) {
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    const columns = page.querySelector<HTMLElement>('.origin-columns')!;
    columns.inert = !reducedMotion;
    columns.setAttribute('aria-hidden', String(!reducedMotion));
    page.dataset.entrance = reducedMotion ? 'ready' : 'intro';
    if (reducedMotion) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const restoreScroll = () => { document.body.style.overflow = previousOverflow; };
    const context = gsap.context(() => {
      const intro = page.querySelector<HTMLElement>('.origin-intro')!;
      const centerIntro = () => {
        if (page.dataset.entrance !== 'intro') return;
        const rect = intro.getBoundingClientRect();
        const x = Number(gsap.getProperty(intro, 'x'));
        const y = Number(gsap.getProperty(intro, 'y'));
        gsap.set(intro, { x: (window.innerWidth - intro.offsetWidth) / 2 - rect.left + x, y: Math.max(0, (window.innerHeight - intro.offsetHeight) / 2 - rect.top + y) });
      };
      centerIntro();
      const observer = new ResizeObserver(centerIntro);
      observer.observe(intro);
      window.addEventListener('resize', centerIntro);
      startOriginTimeline(page, summary, restoreScroll);
      return () => { observer.disconnect(); window.removeEventListener('resize', centerIntro); };
    }, page);
    return () => {
      context.revert();
      page.querySelectorAll('.origin-intro-word').forEach((word) => word.removeAttribute('style'));
      restoreScroll();
    };
  }, [reducedMotion, summary]);

  return { pageRef, reducedMotion };
}

const VARIANTS: Record<OriginId, { puzzle: (props: OriginInteractionProps) => JSX.Element; placeholder: string; title: string; summary: string; instruction: string; lock?: string }> = {
  hyderabad: { puzzle: HyderabadPuzzle, placeholder: 'PLATFORM ?', title: 'Every departure begins with a signal.', summary: 'Sixteen platforms. Four banks of junctions. Join a route and discover what the darkness has broken.', instruction: 'Enter the illuminated platform.', lock: 'Complete a successful rail inspection before entering your answer.' },
  mumbai: { puzzle: MumbaiPuzzle, placeholder: '??:??', title: 'The city keeps its own rhythm.', summary: 'The locals keep their own rhythm. The last one tonight has not shown its time.', instruction: 'Find the last departure.', lock: 'Set the digit wheels to the missing departure time before entering your answer.' },
  kolkata: { puzzle: KolkataPuzzle, placeholder: 'Select a compass direction', title: 'Some things hide in the dark.', summary: 'Letters have scattered from the printing. Not all of them belong to your direction.', instruction: 'Read the hidden direction.', lock: 'Search the dark printing before selecting a compass direction.' },
  jaipur: { puzzle: JaipurPuzzle, placeholder: 'SIGNAL ?', title: 'One light will let you through.', summary: 'Five signals, five lines. Only one of them is actually safe to take.', instruction: 'Find the safe signal.', lock: 'Match every lever to the cabin diagram before entering the safe signal.' },
  goa: { puzzle: GoaPuzzle, placeholder: 'COACH ?-?', title: 'The tide has left you a message.', summary: 'A postcard with no sender, and four luggage stickers out of order. Somewhere between the waves is your place on the Express.', instruction: 'Find where your luggage belongs.', lock: 'Arrange the stickers from smallest wave to tallest before entering your answer.' },
};

/** Five station-specific presentations of the shared origin step; clues and progression stay server-checked. */
export function OriginPage() {
  const game = useGame();
  const { go } = useRouteVeil();
  const origin = game.team?.origin;
  const variant = origin ? VARIANTS[origin] : undefined;
  const alreadySolved = game.team?.solved.includes('origin') ?? false;
  const { pageRef, reducedMotion } = useOriginEntrance(variant?.summary ?? '');
  const [interaction, setInteraction] = useState({ origin, ready: false });
  const [direction, setDirection] = useState('');
  const onReady = useCallback((ready: boolean) => setInteraction({ origin, ready }), [origin]);
  const ready = interaction.origin === origin && interaction.ready;
  const instruction = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (origin === 'hyderabad' && ready) instruction.current?.focus({ preventScroll: true });
  }, [origin, ready]);

  if (!origin || !variant) return <section className="p-6" role="alert"><h1>The Five Departures</h1><p>Your station assignment is unavailable. Return to Journey home and refresh your journey.</p></section>;

  return (
    <section ref={pageRef} className={`origin-page origin-page-${origin}`} data-inspected={ready} data-entrance={reducedMotion ? 'ready' : 'intro'} aria-label={`${originById(origin).name} departure puzzle`}>
      <header className="origin-intro">
        <p className="origin-chapter">The Five Departures / {originById(origin).name}</p>
        <h1 aria-label="The Five Departures"><OriginWords text={variant.title} /></h1>
        <p className="origin-summary"><OriginWords text={variant.summary} /></p>
        <p className="sr-only">{game.team?.teamName}, your journey begins in {originById(origin).name}. Your discovery will be one piece of a departure order no team can complete alone.</p>
      </header>
      <div className="origin-columns">
        <section className="origin-objects" aria-label="Station clues"><variant.puzzle key={origin} onReady={onReady} onDirection={setDirection} /></section>
        <section className="origin-answer passenger-lights" aria-labelledby="origin-instruction">
          <div className="origin-answer-heading"><span>Passenger instruction</span><span>{originById(origin).name} / Origin</span></div>
          <h2 id="origin-instruction" ref={instruction} tabIndex={-1}>{variant.instruction}</h2>
          <p className="origin-answer-summary">Keep your discovery. The signal box will need it, and the other passengers will need you.</p>
          <AnswerForm
            step="origin"
            label="Your answer"
            placeholder={variant.placeholder}
            submitLabel="Confirm departure"
            className="origin-answer-form"
            lockedMessage={ready ? undefined : variant.lock}
            readOnly={origin === 'kolkata'}
            controlled={origin === 'kolkata' ? { value: direction, onChange: setDirection } : undefined}
            rejectedMessage="Not quite. Look again at what your station's clues are telling you."
            onSolved={() => go(() => alreadySolved ? nextPathFor(game.gateContext()) : '/origin/travel', { replace: true })}
          >
            {origin !== 'hyderabad' && <HintSection step="origin" hints={hintsForOrigin(origin)} className="origin-hints" />}
          </AnswerForm>
        </section>
      </div>
      <p className="origin-caption">Five stations. Five instructions. One train that cannot leave without you.</p>
    </section>
  );
}
