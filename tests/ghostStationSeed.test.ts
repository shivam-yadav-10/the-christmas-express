import { describe, expect, it } from 'vitest';
import { Timestamp } from 'firebase/firestore';
import { buildDemoDocuments, DEMO_TEAMS } from '../scripts/lib/demo-data.mjs';
import { compactAnswer, hashAnswer, type AnswerDoc } from '../src/game/answers';
import { ghostStationVariant, TEAM_WORDS } from '../src/game/ghostStation';

describe('Ghost Station seeded server answers', () => {
  it('checks one team-specific final word per demo team, never the old shared answer', async () => {
    const ticketCodes = Object.fromEntries(DEMO_TEAMS.map((team, index) => [team.id, `ABCDEF000000000${index}`]));
    const documents = await buildDemoDocuments({ timestamp: (value: number) => Timestamp.fromMillis(value), ticketCodes });
    const document = documents.find(entry => entry.path === 'answers/ghost-station')?.data as AnswerDoc;
    expect(Object.keys(document.variants).sort()).toEqual(DEMO_TEAMS.map(team => team.id).sort());
    for (const team of DEMO_TEAMS) {
      const variant = document.variants[team.id];
      const word = TEAM_WORDS[ghostStationVariant(team.number)];
      expect(variant.hashes).toContain(await hashAnswer(variant.salt, compactAnswer(word)));
      expect(variant.hashes).not.toContain(await hashAnswer(variant.salt, 'archive'));
      for (const other of TEAM_WORDS.filter(value => value !== word)) {
        expect(variant.hashes).not.toContain(await hashAnswer(variant.salt, compactAnswer(other)));
      }
    }
  });
});
