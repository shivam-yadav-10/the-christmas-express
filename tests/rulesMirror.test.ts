// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STEP_ORDER, releaseKeyForStep, stepNeedsAnswer } from '../src/game/steps';
import { ruleReadsForStep } from '../src/game/readBudget';

/**
 * The read budget counts the documents the security rules read. The app cannot see those, so
 * src/game/readBudget.ts declares them. These tests read firestore.rules and fail if the
 * declaration and the rules ever disagree.
 */
const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');

function body(name: string): string {
  const start = rules.indexOf(`function ${name}(`);
  expect(start, `function ${name} in the rules`).toBeGreaterThan(-1);
  const open = rules.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < rules.length; index += 1) {
    if (rules[index] === '{') depth += 1;
    if (rules[index] === '}') depth -= 1;
    if (depth === 0) return rules.slice(open, index + 1);
  }
  throw new Error(`Unclosed function ${name}`);
}

describe('the read budget matches the security rules', () => {
  it('reads exactly the documents the budget assumes while checking a solve', () => {
    const solving = body('solving');
    // The gets a solve triggers are spread across the helper functions it calls, not inlined here.
    const solveReadFns = ['configData', 'sharedData', 'answerMatches'].map((name) => body(name)).join('\n');
    const reads = [...solveReadFns.matchAll(/get\(\/databases\/\$\(database\)\/documents\/((?:[a-zA-Z/]|\$\([a-zA-Z]+\))+)\)/g)].map((match) => match[1]);
    expect(new Set(reads)).toEqual(new Set(['config/main', 'journey/shared', 'answers/$(step)']));
    // The solve check consults the schedule, the shared journey and the answers, through these functions.
    expect(solving).toContain('released(step)');
    expect(solving).toContain('sharedOk(step)');
    expect(solving).toContain('answerOk(step, before, after)');
  });

  it('asks for the shared journey only on the two steps the budget says', () => {
    const steps = [...body('sharedOk').matchAll(/step == '([a-z-]+)' \? ([^\n]+)/g)]
      .filter((match) => match[2].includes('sharedData()')).map((match) => match[1]);
    expect(steps.sort()).toEqual(['last-ticket', 'network']);
    expect(body('sharedOk')).toContain("resource.data.get('junctionComplete', false)");
    const budgeted = STEP_ORDER.filter((step) => ruleReadsForStep(step) - (releaseKeyForStep(step) ? 1 : 0) - (stepNeedsAnswer(step) ? 1 : 0) === 1);
    expect(budgeted.sort()).toEqual(steps.sort());
  });

  it('skips the schedule only for the steps with no release time', () => {
    expect(body('released')).toContain("releaseKey(step) == ''");
    expect(body('releaseKey')).toContain("step in ['last-ticket', 'deadmans-brake'] ? ''");
    expect(releaseKeyForStep('last-ticket')).toBeNull();
    expect(releaseKeyForStep('deadmans-brake')).toBeNull();
    for (const step of STEP_ORDER.filter((candidate) => candidate !== 'last-ticket' && candidate !== 'deadmans-brake')) expect(releaseKeyForStep(step)).not.toBeNull();
  });

  it('asks for an answer on every step except the ticket', () => {
    expect(body('answerOk')).toContain("step == 'ticket'");
    expect(STEP_ORDER.filter((step) => !stepNeedsAnswer(step))).toEqual(['ticket']);
  });

  it('reads the team once to show a reward, as the budget says', () => {
    const rewards = rules.slice(rules.indexOf('match /rewards/{step}'));
    expect(rewards.match(/get\(\/databases\/\$\(database\)\/documents\/teamState\/\$\(teamId\)\)/g)?.length).toBe(2);
    // Two get() calls on the same document are billed once per request.
    expect(new Set(rewards.match(/get\([^)]+\)\)\)?/g)).size).toBeLessThanOrEqual(2);
  });
});
