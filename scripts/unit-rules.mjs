/**
 * rem-only rules shared by the CLI checker and its tests.
 *
 * Flags, per line:
 *  - pixel lengths such as `12px`, `0.5px` or arbitrary Tailwind values like `w-[3px]`
 *  - Tailwind `*-px` utilities such as `p-px` or `-mt-px`
 */
const PIXEL_LENGTH = /(?<![\w-])-?\d*\.?\d+px\b/g;
const PX_UTILITY = /(?<![\w-])-?[a-z][a-z0-9-]*-px(?![\w-])/g;

/** Return every violation in `text` as `{ line, column, match }` (1-based). */
export function findPxViolations(text) {
  const violations = [];
  text.split(/\r?\n/).forEach((lineText, index) => {
    for (const pattern of [PIXEL_LENGTH, PX_UTILITY]) {
      pattern.lastIndex = 0;
      for (const found of lineText.matchAll(pattern)) {
        violations.push({ line: index + 1, column: (found.index ?? 0) + 1, match: found[0] });
      }
    }
  });
  return violations.sort((left, right) => left.line - right.line || left.column - right.column);
}
