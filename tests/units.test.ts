import { describe, expect, it } from 'vitest';
import { findPxViolations } from '../scripts/unit-rules.mjs';

describe('rem-only unit rules', () => {
  it('flags pixel lengths, arbitrary Tailwind pixel values and *-px utilities', () => {
    const fixture = [
      '.a { margin: 12px; padding: 0.5px; }',
      '<div className="w-[3px] p-px -mt-px" />',
      "gsap.to(el, { x: '-4px' });",
    ].join('\n');
    expect(findPxViolations(fixture).map((violation) => violation.match)).toEqual([
      '12px',
      '0.5px',
      '3px',
      'p-px',
      '-mt-px',
      '-4px',
    ]);
  });

  it('accepts rem, percentages, viewport units and unitless values', () => {
    const fixture = [
      '.a { margin: 0.75rem; width: 50%; height: 100dvh; line-height: 1.5; }',
      '<div className="w-4 px-6 py-2 [animation-delay:120ms]" />',
      "gsap.to(el, { x: '2rem', opacity: 0.5 });",
    ].join('\n');
    expect(findPxViolations(fixture)).toEqual([]);
  });
});
