import type { ReactNode, Ref } from 'react';
import { PageHeading } from '../PageHeading';

export interface PuzzleShellProps {
  /** Shown above the title, for example the stage name. */
  kicker?: string;
  title: string;
  /** A sentence or two of scene-setting, shown under the title. */
  summary?: ReactNode;
  /**
   * The puzzle's own content: a board, a ticket, a diagram. Sits in the left column on wide
   * screens, under the title, and stays in view while the right column scrolls.
   */
  visual?: ReactNode;
  /**
   * The answer form and its hints. Sits in the right column on wide screens, so the puzzle and
   * the place you answer it are visible at the same time instead of stacked one after the other.
   */
  action: ReactNode;
  className?: string;
  /** Optional focus target when arriving from a cinematic. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/**
 * The common frame every puzzle screen is built on, a two-column layout above the `lg` breakpoint
 * (story and puzzle board on the left, the answer on the right, which stays in view while the
 * left column scrolls) collapsing to a single column (story, then board, then answer) below it.
 * Ported from the-lost-light's PuzzlePage, the sibling project this app's patterns come from.
 */
export function PuzzleShell({ kicker, title, summary, visual, action, className = '', headingRef }: PuzzleShellProps) {
  return (
    <section className={`flex flex-1 flex-col px-6 py-16 ${className}`}>
      <article className="mx-auto grid w-full max-w-page items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <header className="text-center lg:text-left">
          <PageHeading kicker={kicker} headingRef={headingRef} className="mt-3">{title}</PageHeading>
          {summary && <p className="mx-auto mt-5 max-w-md text-lg text-parchment/70 lg:mx-0">{summary}</p>}
          {visual && <div className="mt-8 flex flex-col items-center gap-6 lg:items-start">{visual}</div>}
        </header>
        <div className="flex flex-col items-center gap-6 lg:sticky lg:top-8 lg:items-start">{action}</div>
      </article>
    </section>
  );
}
