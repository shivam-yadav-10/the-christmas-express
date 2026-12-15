import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Timestamp } from 'firebase/firestore';
import { compactAnswer, junctionAnswer } from '../src/game/answers';
import { FINAL_PUZZLE_WORDS } from '../src/game/finalPuzzles';
import { STEP_ORDER, type StepId } from '../src/game/steps';
import type { TeamState } from '../src/game/model';
import type { TeamApi } from '../src/game/teamApi';
import { readCounter } from '../src/firebase/readCounter';
import { teamKeyClaimId } from '../src/game/teamKey';
import { TEAM_WORDS, ghostStationVariant } from '../src/game/ghostStation';
import { buildDemoDocuments, DEMO_TEAMS, GHOST_TEAM_ID } from '../scripts/lib/demo-data.mjs';
import { EVIDENCE_CLAIMS, VERDICT_FIELDS } from '../testing materials/override-case';
import { serializeOverrideVerdict } from '../src/game/overrideVerdict';
import { newDevice, readAsOrganizer, startEnvironment, stopEnvironment, writeSeedDocuments } from './support';

const LEGACY_TEAM_IDS = [
  'demo-team-one-x7k2',
  'demo-team-two-m4q9',
  'demo-team-three-p8w3',
  'demo-team-four-q3rt',
];
const TICKET_CODES = Object.fromEntries(DEMO_TEAMS.map((team, index) => [team.id, `ABCDEF000000000${index}`]));

beforeAll(async () => {
  await startEnvironment();
  await writeSeedDocuments(await buildDemoDocuments({ timestamp: (millis) => Timestamp.fromMillis(millis), ticketCodes: TICKET_CODES }));
});

afterAll(async () => {
  await stopEnvironment();
});

async function solve(api: TeamApi, team: TeamState, step: StepId, answer?: string, alreadyNormalized = false): Promise<TeamState> {
  const result = await api.submit(team, step, answer === undefined || alreadyNormalized ? answer : compactAnswer(answer), 0);
  if (!result.ok) throw new Error(`${team.teamName} could not solve ${step}.`);
  return result.team;
}

describe('full seeded demo journey', () => {
  it('takes four teams through the case release directly to the finale', async () => {
    const formerIds = new Set(LEGACY_TEAM_IDS);
    const teams = await Promise.all(DEMO_TEAMS.map(async (demo) => {
      const device = newDevice(readCounter);
      const team = await device.api.signIn(demo.key);
      expect(team).toMatchObject({ teamId: demo.id, teamName: demo.name, origin: demo.origin });
      expect(formerIds.has(team.teamId)).toBe(false);
      return { ...device, demo, team };
    }));

    for (const { demo, team: initialTeam, api } of teams) {
      let team = initialTeam;
      team = await solve(api, team, 'prologue', 'Christmas');
      team = await solve(api, team, 'envelope', TICKET_CODES[demo.id]);
      team = await solve(api, team, 'ticket');
      const originAnswer: Record<string, string> = {
        hyderabad: 'Platform 4',
        mumbai: '21:15',
        goa: 'Coach X-7',
        kolkata: 'East',
      };
      team = await solve(api, team, 'origin', originAnswer[demo.origin]);
      await api.verifyOrigin(team);
      teams.find((entry) => entry.demo.id === demo.id)!.team = team;
    }
    const originState = await readAsOrganizer('journey/shared');
    expect(Object.values(originState?.origins as Record<string, { verified: boolean }>).filter(({ verified }) => verified)).toHaveLength(4);

    const junctionTeam = teams[0];
    expect(await junctionTeam.api.completeJunction(
      junctionTeam.team,
      junctionAnswer('4', '21:15', 'East', 'Green', 'X-7', 'ENTER'),
    )).toBe(true);

    for (const entry of teams) {
      let team = entry.team;
      for (const [step, answer] of [
        ['vanishing', 'Diverted'],
        ['bombay', 'Mumbai'],
        ['missing-coach', 'Beacon'],
        ['ghost-station', TEAM_WORDS[ghostStationVariant(team.teamNumber)]],
      ] as const) {
        team = await solve(entry.api, team, step, answer);
      }
      await entry.api.revealGhost(team);
      entry.team = team;
      if (entry === teams[0]) expect((await entry.api.loadShared()).ghost.ready).toBe(false);
    }

    const ghost = teams.find(({ demo }) => demo.id === GHOST_TEAM_ID);
    expect(ghost).toBeDefined();
    expect((await readAsOrganizer('journey/shared'))?.ghost).toMatchObject({ revealed: true, ready: true, reversed: false, teamId: GHOST_TEAM_ID });
    const verdict = serializeOverrideVerdict({
      killer: VERDICT_FIELDS[0].options[0], framed: VERDICT_FIELDS[1].options[0],
      motive: VERDICT_FIELDS[2].options[0], access: VERDICT_FIELDS[3].options[0],
      evidence: {
        brandy: { chapter: EVIDENCE_CLAIMS[0].expected, page: String(EVIDENCE_CLAIMS[0].pages[0]) },
        timing: { chapter: EVIDENCE_CLAIMS[1].expected, page: String(EVIDENCE_CLAIMS[1].pages[0]) },
        opportunity: { chapter: EVIDENCE_CLAIMS[2].expected, page: String(EVIDENCE_CLAIMS[2].pages[0]) },
        physical: { chapter: EVIDENCE_CLAIMS[3].expected, page: String(EVIDENCE_CLAIMS[3].pages[0]) },
        motive: { chapter: EVIDENCE_CLAIMS[4].expected, page: String(EVIDENCE_CLAIMS[4].pages[0]) },
      },
    });
    expect(verdict).not.toBeNull();
    expect(await ghost!.api.reverseOverride(ghost!.team, 'wrong')).toBe(false);
    expect(await ghost!.api.reverseOverride(ghost!.team, verdict!)).toBe(true);
    expect((await teams[0].api.loadShared()).ghost.reversed).toBe(true);

    const winners: boolean[] = [];
    for (const entry of teams) {
      expect(await entry.api.claimVictory(entry.team)).toBe(false);
      entry.team = await solve(entry.api, entry.team, 'last-ticket', FINAL_PUZZLE_WORDS['last-ticket']);
      expect(await entry.api.claimVictory(entry.team)).toBe(false);
      entry.team = await solve(entry.api, entry.team, 'deadmans-brake', FINAL_PUZZLE_WORDS['deadmans-brake']);
      winners.push(await entry.api.claimVictory(entry.team));
    }
    expect(winners.filter(Boolean)).toHaveLength(1);
    expect(winners[0]).toBe(true);
    expect((await readAsOrganizer('finale/winner'))?.teamId).toBe(teams[0].demo.id);

    for (const entry of teams) {
      expect(entry.team.solved).toEqual([...STEP_ORDER.slice(0, 8), 'last-ticket', 'deadmans-brake']);
      expect((await readAsOrganizer(`teamState/${entry.demo.id}`))?.solved).toEqual([...STEP_ORDER.slice(0, 8), 'last-ticket', 'deadmans-brake']);
    }

    for (const id of LEGACY_TEAM_IDS) {
      expect(await readAsOrganizer(`teamState/${id}`)).toBeUndefined();
    }
    for (const key of ['DEMO-ONE', 'DEMO-TWO', 'DEMO-THREE', 'DEMO-FOUR']) {
      const claimId = await teamKeyClaimId(key);
      const claim = await readAsOrganizer(`teamKeyClaims/${claimId}`);
      if (claim) expect(LEGACY_TEAM_IDS).not.toContain(claim.teamId);
    }
  });
});
