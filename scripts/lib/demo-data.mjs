/**
 * The demo teams, answers and schedule used to try the game in the emulator and in the test project.
 * Every value here is a demo value. The real event's answers, teams and keys come from private files
 * that are not in the repository (the organizer seed script, Task 6).
 *
 * The same documents are written by scripts/seed-emulator.mjs (client SDK, local emulator) and
 * scripts/seed-test-project.mjs (Admin SDK, the cloud test project).
 */
import { compactAnswer, hashAnswer, junctionAnswer, newSalt } from '../../src/game/answers.ts';
import { FINAL_PUZZLE_WORDS } from '../../src/game/finalPuzzles.ts';
import { DEMO_PUNCH_POSITION, deriveDemoProofCode } from '../../src/game/proofCode.ts';
import { teamKeyClaimId } from '../../src/game/teamKey.ts';
import { TEAM_WORDS, ghostStationVariant } from '../../src/game/ghostStation.ts';
import { EVIDENCE_CLAIMS, VERDICT_FIELDS } from '../../testing materials/override-case.ts';

const HOUR = 3_600_000;
export const RELEASE_KEYS = ['prologue', 'origin', 'junction', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'];

export const DEMO_TEAMS = [
  { key: 'DEMO-ADITI-4821', id: 'demo-team-aditi-rao-7f2k', name: 'Aditi Rao', number: 1, origin: 'hyderabad', ticketClue: 'reception' },
  { key: 'DEMO-KABIR-9364', id: 'demo-team-kabir-mehta-9q2m', name: 'Kabir Mehta', number: 2, origin: 'mumbai', ticketClue: 'printers' },
  { key: 'DEMO-MEERA-2187', id: 'demo-team-meera-iyer-p8w3', name: 'Meera Iyer', number: 3, origin: 'goa', ticketClue: 'pantry' },
  { key: 'DEMO-ROHAN-6503', id: 'demo-team-rohan-sen-q3rt', name: 'Rohan Sen', number: 4, origin: 'kolkata', ticketClue: 'reception' },
];

for (const team of DEMO_TEAMS) {
  team.proof = deriveDemoProofCode(`1225-000${team.number}`, DEMO_PUNCH_POSITION[team.origin]);
}

const PREVIOUS_DEMO_TEAMS = [
  { key: 'DEMO-ONE', id: 'demo-team-one-x7k2' },
  { key: 'DEMO-TWO', id: 'demo-team-two-m4q9' },
  { key: 'DEMO-THREE', id: 'demo-team-three-p8w3' },
  { key: 'DEMO-FOUR', id: 'demo-team-four-q3rt' },
];

export async function buildPreviousDemoCleanupPaths() {
  const paths = [];
  for (const team of PREVIOUS_DEMO_TEAMS) {
    paths.push(
      `teamState/${team.id}`,
      `teamState/${team.id}/rewards/prologue`,
      `teamState/${team.id}/rewards/origin`,
      `teamKeyClaims/${await teamKeyClaimId(team.key)}`,
    );
  }
  return paths;
}

/**
 * The Ghost Passenger team for this demo run (spec §3 "Ghost Passenger team", §11 reveal): chosen
 * ahead of time, like the organizer's private assignment would be, and never exposed to the client
 * until the Ghost Station reveal copies it into `journey/shared.ghost.teamId`. Kabir Mehta's
 * origin (Mumbai) matches the spec's own retrospective evidence ("their ticket number appeared
 * partly hidden in the Mumbai log"), so it is the natural pick here.
 */
export const GHOST_TEAM_ID = 'demo-team-kabir-mehta-9q2m';

/** Build the organizer-only answer document from the approved case. */
export async function buildOverrideAnswerDocument() {
  const findings = VERDICT_FIELDS.map((field) => compactAnswer(field.options[0]));
  const combinations = EVIDENCE_CLAIMS.reduce(
    (previous, claim) => previous.flatMap((parts) => claim.pages.map((page) => [...parts, `${claim.expected.toLowerCase()}:${page}`])),
    [[]],
  );
  const salt = newSalt();
  const hashes = await Promise.all(combinations.map((references) => hashAnswer(salt, [...findings, ...references].join('|'))));
  return { step: 'override', variants: { all: { salt, hashes } } };
}

const ANSWERS = {
  prologue: { all: 'christmas' },
  origin: { hyderabad: 'platform4', mumbai: '2115', kolkata: 'east', jaipur: 'green', goa: 'coachx7' },
  vanishing: { all: 'diverted' },
  bombay: { all: 'mumbai' },
  'missing-coach': { all: 'beacon' },
  'ghost-station': Object.fromEntries(DEMO_TEAMS.map(team => [team.id, TEAM_WORDS[ghostStationVariant(team.number)]])),
  network: { all: 'restored', ghost: 'restored' },
  'last-ticket': { all: FINAL_PUZZLE_WORDS['last-ticket'] },
  'deadmans-brake': { all: FINAL_PUZZLE_WORDS['deadmans-brake'] },
};

/** Puzzle 1's hidden metadata, awarded as a reward once a team solves its own origin (spec §6). */
const ORIGIN_REWARDS = {
  hyderabad: [
    { label: 'Punch position', value: '4' },
    { label: 'Symbol', value: 'Charminar arch' },
    { label: 'Route colour', value: 'Amber' },
    { label: 'Hidden word', value: 'BEGIN' },
  ],
  mumbai: [
    { label: 'Punch position', value: '9' },
    { label: 'Symbol', value: 'Film reel' },
    { label: 'Route colour', value: 'Red' },
    { label: 'Hidden word', value: 'AFTER' },
  ],
  kolkata: [
    { label: 'Punch position', value: '2' },
    { label: 'Symbol', value: 'Bridge' },
    { label: 'Route colour', value: 'Blue' },
    { label: 'Hidden word', value: 'READ' },
  ],
  jaipur: [
    { label: 'Punch position', value: '7' },
    { label: 'Symbol', value: 'Jaipur lattice' },
    { label: 'Route colour', value: 'Green' },
    { label: 'Hidden word', value: 'ONLY' },
  ],
  goa: [
    { label: 'Punch position', value: '5' },
    { label: 'Symbol', value: 'Postcard stamp' },
    { label: 'Route colour', value: 'Turquoise' },
    { label: 'Hidden word', value: 'MARKED' },
  ],
};

const ROUTE_COLOURS = { hyderabad: 'Amber', mumbai: 'Red', kolkata: 'Blue', jaipur: 'Green', goa: 'Turquoise' };

/** Printed ticket details for a demo team. */
export function demoTicket(team) {
  return { number: `1225-000${team.number}`, coach: 'B2', seat: String(10 + team.number), routeColour: ROUTE_COLOURS[team.origin] };
}

/**
 * Every document to write, as `{ path, data }`.
 * `timestamp(ms)` makes a Firestore timestamp for whichever SDK is writing.
 */
export async function buildDemoDocuments({ timestamp, ticketCodes, now = Date.now() }) {
  const codes = DEMO_TEAMS.map((team) => ticketCodes?.[team.id]);
  if (codes.some((code) => typeof code !== 'string' || !/^[A-Z0-9]{16}$/.test(code)) || new Set(codes).size !== codes.length) {
    throw new Error('Provide one unique 16-character ticket check-in code for every demo team.');
  }
  const documents = [];
  const open = Object.fromEntries(RELEASE_KEYS.map((key) => [key, timestamp(now - HOUR)]));
  documents.push({ path: 'config/main', data: { releases: open, opened: [], held: [] } });
  documents.push({
    path: 'journey/shared',
    data: {
      origins: {},
      junction: { complete: false, lettersAccepted: false, accepted: {} },
      ghost: { revealed: false, ready: false, teamId: null, reversed: false },
      network: { contributors: [] },
    },
  });

  for (const [step, variants] of Object.entries({ ...ANSWERS, envelope: ticketCodes })) {
    const entries = {};
    for (const [variant, answer] of Object.entries(variants)) {
      const salt = newSalt();
      entries[variant] = { salt, hashes: [await hashAnswer(salt, compactAnswer(answer))] };
    }
    documents.push({ path: 'answers/override', data: await buildOverrideAnswerDocument() });
    documents.push({ path: `answers/${step}`, data: { step, variants: entries } });
  }

  // Puzzle 2's combined control-panel-plus-letters answer (spec §7): one value per labelled
  // field (platform, departure, approach, signal, coach), typed as that field asks for it, plus
  // the ticket-letter layer. junctionAnswer() normalizes each part on its own before joining them.
  {
    const salt = newSalt();
    const normalized = junctionAnswer('4', '21:15', 'east', 'green', 'x-7', 'enter');
    documents.push({
      path: 'answers/junction',
      data: { step: 'junction', variants: { all: { salt, hashes: [await hashAnswer(salt, normalized)] } } },
    });
  }

  // The organizer's private Ghost Passenger assignment (spec §3, §16 "Security boundary"):
  // never readable by a team directly; only copied into journey/shared at the moment of reveal.
  documents.push({ path: 'organizer/assignment', data: { ghostTeamId: GHOST_TEAM_ID } });

  for (const team of DEMO_TEAMS) {
    documents.push({
      path: `teamState/${team.id}`,
      data: {
        teamId: team.id,
        teamName: team.name,
        teamNumber: team.number,
        origin: team.origin,
        active: true,
        assignedUids: [],
        ticket: demoTicket(team),
        ticketClue: team.ticketClue,
        solved: [],
        junctionComplete: false,
        stepTimes: {},
        attempts: {},
        hints: { total: 0, byStep: {} },
        lastSeenAt: null,
      },
    });
    documents.push({ path: `teamKeyClaims/${await teamKeyClaimId(team.key)}`, data: { teamId: team.id, active: true } });
    documents.push({ path: `teamState/${team.id}/rewards/prologue`, data: { step: 'prologue', items: [{ label: 'Demo reward', value: 'BEGIN' }] } });
    documents.push({ path: `teamState/${team.id}/rewards/origin`, data: { step: 'origin', items: ORIGIN_REWARDS[team.origin] } });
  }
  return documents;
}

export const DEMO_HELP = [
  `Team keys:  ${DEMO_TEAMS.map((team) => `${team.key} (${team.name}${team.id === GHOST_TEAM_ID ? ', Ghost Passenger' : ''})`).join(' · ')}`,
  'Demo answers for organizers (case and punctuation do not matter):',
  '  prologue: christmas',
  '  envelope: use the team-specific code from the private ticket manifest; ticket: acknowledge',
  '  origin: hyderabad platform4 | mumbai 21:15 | goa coach x-7 | kolkata east',
  '  Junction console: platform 4, departure 21:15, approach east, signal green, coach X-7, letters ENTER',
  '  vanishing: diverted   bombay: mumbai   missing-coach: beacon',
  '  ghost-station: team-specific seven-letter route word (see team table)',
  '  override: consult the approved case verdict and supporting pages',
  `  last-ticket: ${FINAL_PUZZLE_WORDS['last-ticket']} (revealed and sent automatically after the fourth room)`,
  `  deadmans-brake: ${FINAL_PUZZLE_WORDS['deadmans-brake']} (revealed and sent automatically once the van stops)`,
].join('\n');
