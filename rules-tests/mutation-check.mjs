// Mutation check: break one rule at a time and confirm the tests notice.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const original = readFileSync('firestore.rules', 'utf8');
const mutations = [
  ['answer check removed', '          && answerOk(step, before, after);', '          && true;'],
  ['release time check removed', '          && released(step)\n', '          && true\n'],
  ['shared-state check removed', '          && sharedOk(step)\n', '          && true\n'],
  ['step order check removed', '          && after.solved[n] == step\n', '          && true\n'],
  ['server time check removed', '          && after.stepTimes[step] == request.time\n', '          && true\n'],
  ['one-step-at-a-time check removed', '          && after.solved.size() == n + 1\n', '          && true\n'],
  ['device limit raised', 'after.assignedUids.size() <= 3\n', 'after.assignedUids.size() <= 30\n'],
  ['team hint cap removed', '          && after.hints.total <= 12\n', '          && true\n'],
  ['step hint cap removed', '          && after.hints.byStep[step] <= 3;', '          && true;'],
  ['reward gate removed', "              && step in get(/databases/$(database)/documents/teamState/$(teamId)).data.solved);", '              );'],
  ['origin variant ignored', "((step == 'origin' && before.origin in variants) ? variants[before.origin] : variants['all'])", "variants['all']"],
  ['held ignored', "!(releaseKey(step) in configData().get('held', []))", 'true'],
  ['answers made readable', '      allow read: if organizer();\n      allow write: if false;\n    }\n\n    match /organizer', '      allow read: if signedIn();\n      allow write: if false;\n    }\n\n    match /organizer'],
  ['membership check removed from reads', 'allow get: if organizer() || isMember(resource.data);', 'allow get: if signedIn();'],
  ['origin-verify membership check removed', 'request.auth.uid in team.assignedUids\n          && \'origin\' in team.solved', "true\n          && 'origin' in team.solved"],
];

const dir = mkdtempSync(join(tmpdir(), 'rules-'));
let survived = 0;
for (const [name, from, to] of mutations) {
  if (!original.includes(from)) {
    console.log(`?  ${name}: pattern not found, fix the mutation`);
    survived += 1;
    continue;
  }
  const file = join(dir, 'mutant.rules');
  writeFileSync(file, original.replace(from, to));
  const run = spawnSync('npx', ['vitest', 'run', '--config', 'vitest.rules.config.ts'], { env: { ...process.env, RULES_FILE: file }, encoding: 'utf8', shell: true });
  const output = `${run.stdout}${run.stderr}`;
  const failed = /Tests\s+(\d+) failed/.exec(output)?.[1];
  if (failed) console.log(`ok  ${name}: caught by ${failed} test(s)`);
  else {
    console.log(`!!  ${name}: NOT CAUGHT`);
    survived += 1;
  }
}
console.log(survived === 0 ? '\nAll mutations caught.' : `\n${survived} mutation(s) survived.`);
process.exit(survived === 0 ? 0 : 1);
