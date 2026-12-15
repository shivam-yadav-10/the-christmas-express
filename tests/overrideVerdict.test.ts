import { describe, expect, it } from 'vitest';
import { serializeOverrideVerdict, type OverrideVerdict } from '../src/game/overrideVerdict';

function verdict(): OverrideVerdict {
  return {
    killer: 'Person A', framed: 'Person B', motive: 'Motive A', access: 'Method A',
    evidence: {
      brandy: { chapter: 'E01', page: '1' },
      timing: { chapter: 'E02', page: '2' },
      opportunity: { chapter: 'E03', page: '3' },
      physical: { chapter: 'E04', page: '4' },
      motive: { chapter: 'E05', page: '5' },
    },
  };
}

describe('override verdict serialization', () => {
  it('uses a stable field order and normalizes findings', () => {
    expect(serializeOverrideVerdict(verdict())).toBe('persona|personb|motivea|methoda|e01:1|e02:2|e03:3|e04:4|e05:5');
  });

  it('rejects missing and malformed references', () => {
    const answer = verdict();
    answer.evidence.brandy = { chapter: 'E02', page: '' };
    expect(serializeOverrideVerdict(answer)).toBeNull();
    answer.evidence.brandy = { chapter: 'E99', page: '1' };
    expect(serializeOverrideVerdict(answer)).toBeNull();
    answer.evidence.brandy = { chapter: 'E02', page: '1|e03:2' };
    expect(serializeOverrideVerdict(answer)).toBeNull();
    answer.evidence.brandy = { chapter: 'E02', page: '7' };
    expect(serializeOverrideVerdict(answer)).toBeNull();
  });

  it('rejects missing or excessively long findings', () => {
    expect(serializeOverrideVerdict({ ...verdict(), killer: '' })).toBeNull();
    expect(serializeOverrideVerdict({ ...verdict(), killer: 'a'.repeat(201) })).toBeNull();
  });
});
