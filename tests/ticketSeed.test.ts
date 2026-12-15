// @vitest-environment node
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Timestamp } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { buildDemoDocuments, DEMO_TEAMS } from '../scripts/lib/demo-data.mjs';
import { generateTicketCodes, writeTicketManifest } from '../scripts/lib/ticket-manifest.mjs';
import { compactAnswer, hashAnswer } from '../src/game/answers';

describe('physical ticket seed', () => {
  it('creates distinct codes and stores matching team-specific hashes, not plaintext', async () => {
    const codes = generateTicketCodes();
    const documents = await buildDemoDocuments({ timestamp: Timestamp.fromMillis, ticketCodes: codes });
    const variants = documents.find(({ path }) => path === 'answers/envelope')!.data.variants;
    expect(new Set(Object.values(codes)).size).toBe(DEMO_TEAMS.length);
    for (const team of DEMO_TEAMS) {
      expect(codes[team.id]).toMatch(/^[A-F0-9]{16}$/);
      expect(variants[team.id].hashes).toContain(await hashAnswer(variants[team.id].salt, compactAnswer(codes[team.id])));
      expect(JSON.stringify(documents)).not.toContain(codes[team.id]);
      expect(documents.find(({ path }) => path === `teamState/${team.id}`)?.data.ticketClue).toBe(team.ticketClue);
    }
    expect(variants.all).toBeUndefined();
  });

  it('rejects missing and duplicate ticket codes', async () => {
    await expect(buildDemoDocuments({ timestamp: Timestamp.fromMillis, ticketCodes: {} })).rejects.toThrow('unique');
    const duplicate = Object.fromEntries(DEMO_TEAMS.map((team) => [team.id, 'AAAAAAAAAAAAAAAA']));
    await expect(buildDemoDocuments({ timestamp: Timestamp.fromMillis, ticketCodes: duplicate })).rejects.toThrow('unique');
  });

  it('creates a printable manifest outside the project without overwriting an existing file', () => {
    const directory = mkdtempSync(join(tmpdir(), 'express-ticket-test-'));
    const manifest = join(directory, 'tickets.txt');
    try {
      const codes = generateTicketCodes();
      expect(writeTicketManifest(manifest, codes)).toBe(manifest);
      const text = readFileSync(manifest, 'utf8');
      for (const team of DEMO_TEAMS) {
        expect(text).toContain(team.name);
        expect(text).toContain(team.ticketClue);
        expect(text).toContain(codes[team.id].match(/.{4}/g)!.join('-'));
      }
      expect(() => writeTicketManifest(manifest, codes)).toThrow();
      expect(() => writeTicketManifest(join(process.cwd(), 'tickets.txt'), codes)).toThrow('outside');
      expect(() => writeTicketManifest(join(process.cwd(), '..not-outside.txt'), codes)).toThrow('outside');
    } finally {
      unlinkSync(manifest);
      rmdirSync(directory);
    }
  });
});
