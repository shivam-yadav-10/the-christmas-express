import { Link } from 'react-router-dom';
import type { ScreenDefinition } from '../game/screens';
import { stageById } from '../game/stages';
import { FairyLights } from '../components/FairyLights';
import { SnowLayer } from '../components/SnowLayer';
import { PageHeading } from '../components/PageHeading';

/** Themed stand-in for a screen that a later task builds. */
export function PlaceholderScreen({ screen }: { screen: ScreenDefinition }) {
  const stage = screen.stage ? stageById(screen.stage) : null;
  const fullScreen = screen.layout === 'cinematic' || screen.layout === 'public';

  const body = (
    <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
      <PageHeading kicker={`Screen ${screen.number}${stage ? ` · ${stage.title}` : ''}`}>{screen.title}</PageHeading>
      <p className="text-lg text-parchment/70">{screen.summary}</p>
      <p className="board-panel px-4 py-2 text-xs text-steel">Platform under construction · built in Task {screen.task}</p>
      <Link to="/" className="font-board text-xs uppercase tracking-widest text-gold-soft underline underline-offset-4">
        Back to the platform
      </Link>
    </div>
  );

  if (!fullScreen) return <section className="flex flex-1 items-center justify-center py-16">{body}</section>;

  return (
    <section className="relative flex min-h-dvh flex-1 items-center justify-center overflow-hidden px-6 py-24">
      <FairyLights />
      {screen.layout === 'cinematic' && <SnowLayer density="sparse" />}
      {body}
    </section>
  );
}
