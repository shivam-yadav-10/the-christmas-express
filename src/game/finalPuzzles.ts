import type { StepId } from './steps';
import bodyFont from '@fontsource-variable/nunito/index.css?inline';
import boardFont from '@fontsource-variable/jetbrains-mono/index.css?inline';
import journeyStyles from '../theme/journey.css?inline';
import liveStyles from '../components/puzzle/live-puzzle.css?inline';

/**
 * The last two puzzles run as self-contained documents inside an iframe (the approved mockups in
 * `testing materials/`). Each reveals a code word once its final room is cleared and posts it to the
 * app, which submits it like any other answer. The words are not secret: the server only accepts the
 * step for a team that has reached it, exactly like the Ghost Station words.
 */
export type FinalPuzzleStep = Extract<StepId, 'last-ticket' | 'deadmans-brake'>;

export const FINAL_PUZZLE_WORDS: Readonly<Record<FinalPuzzleStep, string>> = {
  'last-ticket': 'KHANDALA',
  'deadmans-brake': 'HALTED',
};

/** Configuration the embedded document reads from `window.__LIVE__`. */
export interface LivePuzzleConfig {
  step: FinalPuzzleStep;
  word: string;
  /** localStorage key holding the stages this team has cleared, so a refresh resumes. */
  storageKey: string;
}

export interface PuzzleCompleteMessage {
  type: 'puzzle-complete';
  step: FinalPuzzleStep;
  word: string;
}

export function livePuzzleConfig(step: FinalPuzzleStep, teamId: string): LivePuzzleConfig {
  return { step, word: FINAL_PUZZLE_WORDS[step], storageKey: `tce:${step}:${teamId}` };
}

/** Inject shared journey styling and live configuration before the document's own script. */
export function liveSrcdoc(html: string, config: LivePuzzleConfig): string {
  const index = html.indexOf('<script>');
  if (index < 0) throw new Error('The puzzle document has no script to configure.');
  const head = html.indexOf('</head>');
  if (head < 0 || head > index) throw new Error('The puzzle document has no head to theme.');
  // JSON.stringify output is inert inside a script element once `<` is escaped.
  const json = JSON.stringify(config).replace(/</g, '\\u003c');
  const styles = `<style data-journey-theme>${bodyFont}\n${boardFont}\n${liveStyles}\n${journeyStyles}</style>`;
  return `${html.slice(0, head)}${styles}${html.slice(head, index)}<script>window.__LIVE__=${json};</script>${html.slice(index)}`
    .replace(/<html\b/, '<html data-live-puzzle');
}

/**
 * Lets the host's video backdrop show through the document: the page background becomes a dark,
 * translucent tint so the puzzle stays readable, and both sides share a dark colour scheme
 * (browsers paint an opaque canvas behind an iframe whose colour scheme differs from its host).
 */
export function withBackdrop(html: string): string {
  const index = html.indexOf('</head>');
  if (index < 0) throw new Error('The puzzle document has no head to style.');
  const style = '<style>:root,html{color-scheme:dark!important;background:transparent!important}'
    + 'body{background:linear-gradient(180deg,rgb(4 8 10/.5),rgb(4 8 10/.72))!important;background-attachment:fixed!important}</style>';
  return `${html.slice(0, index)}${style}${html.slice(index)}`;
}

export function isPuzzleCompleteMessage(data: unknown, step: FinalPuzzleStep): data is PuzzleCompleteMessage {
  if (typeof data !== 'object' || data === null) return false;
  const message = data as Partial<PuzzleCompleteMessage>;
  return message.type === 'puzzle-complete' && message.step === step && typeof message.word === 'string' && message.word.length <= 64;
}
