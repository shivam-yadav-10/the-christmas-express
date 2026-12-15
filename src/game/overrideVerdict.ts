import { compactAnswer } from './answers';

export const OVERRIDE_CLAIMS = ['brandy', 'timing', 'opportunity', 'physical', 'motive'] as const;
export type OverrideClaim = (typeof OVERRIDE_CLAIMS)[number];

export interface OverrideReference {
  chapter: string;
  page: string;
}

export interface OverrideVerdict {
  killer: string;
  framed: string;
  motive: string;
  access: string;
  evidence: Record<OverrideClaim, OverrideReference>;
}

/**
 * Serializes a complete verdict for server-side verification.
 * Returns null if any finding or chapter/page reference is missing or malformed.
 */
export function serializeOverrideVerdict(verdict: OverrideVerdict): string | null {
  const findings = [verdict.killer, verdict.framed, verdict.motive, verdict.access].map(compactAnswer);
  if (findings.some((value) => !value || value.length > 200)) return null;
  const references = OVERRIDE_CLAIMS.map((claim) => verdict.evidence[claim]);
  const pageCounts: Readonly<Record<string, number>> = { E01: 5, E02: 5, E03: 5, E04: 6, E05: 5, E06: 5, E07: 7, E08: 6 };
  if (references.some((reference) => !reference || !/^E0[1-8]$/.test(reference.chapter)
    || !/^[1-7]$/.test(reference.page) || Number(reference.page) > pageCounts[reference.chapter])) return null;
  return [...findings, ...references.map(({ chapter, page }) => `${chapter.toLowerCase()}:${page}`)].join('|');
}
