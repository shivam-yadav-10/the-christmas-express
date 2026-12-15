import { MAX_STEP_HINTS } from './model';
import type { OriginId } from './origins';
import type { StepId } from './steps';

/**
 * Hint text for each step, public from the start (spec §4.1: "hints are typed config files").
 * Only the counters in teamState are enforced by the server (firestore.rules buyingHint); the
 * text itself carries no secret, the same way a human organiser's spoken hint wouldn't.
 *
 * At most MAX_STEP_HINTS entries per step. A step with no entries here has no hints to offer.
 */
export const HINTS: Partial<Record<StepId, readonly string[]>> = {
  prologue: [
    'The departure board is not broken. It is just running fast, the same way the station clock is.',
    'Shift every letter back three places in the alphabet: F becomes C, K becomes H, and so on.',
    'The decoded word is a single, very familiar one: the reason the Express is running tonight at all.',
  ],
  envelope: [
    'Start at the mail room. Each strip tells you where to go next.',
    'The siding is a dead end; follow the route that reaches the depot instead.',
    'Read the letter fragments in the order you travelled. The station note confirms the office location.',
  ],
  vanishing: [
    'Start with the slip leaving The Junction at 21:15. Match both the arrival station and arrival time to the next departure.',
    'The stamps are on the reverse of each slip. Read them only after you have connected all eight records.',
    'The completed route returns to The Junction after looping through the same stops. The stamp sequence names what happened to the route.',
  ],
  bombay: [
    'The outer poster is not the only sheet in the archive. Try its loose corner.',
    'Old paper can hide its message until it burns. Look on the page for something that could strike a flame.',
    'The star beside the archive heading is a lighter. Hold it for three uninterrupted seconds after peeling the poster, then read the city name formed by the settled ash.',
  ],
  'missing-coach': [
    'Work the logic grid field by field: eliminate what cannot be true before you guess what is.',
    'Package 1225-XMAS does not belong to the legitimate manifest, and its seal was already broken.',
    "X-7's emergency beacon points to an abandoned line, not a registered station. Name what that makes the coach's status.",
  ],
  'ghost-station': [
    'Weigh three coins against three. The heavy group, or the three left aside if level, contains the counterfeit. Compare two from that group with your last weighing.',
    'Take Goat first. Return alone, carry Wolf or Cabbage, bring Goat back, carry the other cargo, return alone, then deliver Goat. Only final deliveries determine the witnesses.',
    'Complete the court with one queen per row, column and diagonal. Read its column emblems from Row 1 down. Set coupled rings 2, 4 and 6 before correcting independent rings 1, 3, 5 and 7.',
  ],
  network: [
    'No team holds the whole network. Share what your fragment actually says, not just what you think it means.',
    'Every restored route eventually points toward the same place.',
    'The network is only complete once every team\u2019s fragment is placed and the Ghost team has reversed its override.',
  ],
  'last-ticket': [
    'Each of the four rooms keeps its own whispered clues in the emergency protocol manual below it.',
    'Your past self repeats your recording exactly. Plan both loops before you press record.',
    'The code word appears once the fourth room is clear, and is sent for you automatically.',
  ],
};

/**
 * Puzzle 1 has a different puzzle per origin, so its hints are keyed by origin rather than by step.
 * Every team only ever sees its own origin's hints; the server only allows hints for `origin`
 * once that is the team's current step.
 */
export const ORIGIN_HINTS: Partial<Record<OriginId, readonly string[]>> = {
  hyderabad: [
    'Draw a continuous route from the approach light through all five junction columns.',
    'A failed test marks the broken rail permanently for this visit. Preserve the intact prefix and try another branch.',
    'Platform destinations shift after failure, but discovered breaks stay marked. Trust the rails, not a platform label.',
  ],
  mumbai: [
    'Look at the gap between each departure, not the times themselves.',
    'Every gap on the board is the same number of minutes. The ticket clue tells you a bigger gap to add.',
    'Add the ticket clue to the last time on the board, in minutes. Set all four digit wheels to that time to unlock the answer field.',
  ],
  kolkata: [
    'Sweep the flashlight over the dark printing. Look beyond the first marks you find.',
    'Discovered letters stay visible. Continue searching until the compass releases.',
    'Not every mark belongs to the message. Find a compass direction among the stray ink, select it, then confirm your departure.',
  ],
  jaipur: [
    'Four of the five signals are showing danger or caution. Only one is actually safe.',
    'The cabin diagram sets every lever: red down, yellow halfway, green up.',
    'Match all five levers to the diagram. Only then can you enter the green signal as your answer.',
  ],
  goa: [
    'The postcard is not decoration. The height of each wave sets a reading order for the stickers.',
    'Line the stickers up from the smallest wave to the tallest, not by their letters.',
    'Drag the stickers into rising wave-height order, or focus each sticker and use Left / Right. This unlocks the answer field; read the fragments in that order.',
  ],
};

/** Hint text for a step, trimmed to what the server will actually allow the team to buy. */
export function hintsForStep(step: StepId): readonly string[] {
  return (HINTS[step] ?? []).slice(0, MAX_STEP_HINTS);
}

/** Hint text for an origin's own Puzzle 1 variant. */
export function hintsForOrigin(origin: OriginId): readonly string[] {
  return (ORIGIN_HINTS[origin] ?? []).slice(0, MAX_STEP_HINTS);
}
