# Data model and security

The enforcement lives in [`firestore.rules`](../firestore.rules) and is tested with the Firestore emulator (`npm run test:rules`). The TypeScript shapes are in `src/game/model.ts`. Navigation (which screen a team may open) is in `src/game/gating.ts` and follows the same rules, but the server never trusts it.

## How answers stay secret

Teams cannot read answers. They cannot even read the hashes.

1. The app sends the player's answer, normalized with `compactAnswer` (lowercase letters and digits only), inside the write that marks the step solved.
2. Firestore rules read `answers/{step}` on the team's behalf, compute `sha256(salt + ":" + answer)` as lowercase hex, and allow the write only if that hash is in the stored list.
3. A wrong answer is refused by the database. A correct one is recorded with a server timestamp.

Rules cannot be skipped by editing the app: a modified app still has to send the right answer.

Hashing contract (shared by the rules, `src/game/answers.ts` and the seed script):

| Item | Value |
|---|---|
| Normalization | `compactAnswer`: NFKD, lowercase, keep `a-z` and `0-9` |
| Hash | `lowercase hex( SHA-256( salt + ":" + normalizedAnswer ) )` |
| Salt | A random value per variant, stored next to its hashes |
| Last Ticket | One combined value, `destination|proofCode`, each part normalized (`lastTicketAnswer`) |
| Case verdict | Four normalized findings followed by five `chapter:page` references, joined with `|` (`serializeOverrideVerdict`) |

Rules return the hex digest in uppercase, so they call `.lower()` before comparing. The stored hashes are lowercase.

Which variant applies, first match wins: a variant named for the **team id**, then (Puzzle 1 only) a variant named for the team's **origin**, then `all`. The envelope check-in is stricter: it requires a team-id variant and never accepts `all`. This is how each origin has its own answer, how the Ghost team gets its own Ghost Station and redemption answers, and how each team gets its own proof code, without any list that reveals which team is special.

Ticket locations and the intermediate location check are client-side and are not security boundaries. The physical code is server-checked, but the successful normalized code is retained in `teamState.answerCheck` and is readable by that team's devices until another answer replaces it. The app's guess cooldown is client-side, not server-enforced rate limiting.

## Collections

| Path | Teams can | Notes |
|---|---|---|
| `teamKeyClaims/{sha256(key)}` | read one by exact name | Maps a key to a team. Cannot be listed. |
| `teamState/{teamId}` | read their own; take three kinds of update | See below. Use unguessable team ids. |
| `teamState/{teamId}/rewards/{step}` | read once that step is solved | Punch positions, hidden words and so on. |
| `config/main` | read | Release times, organizer overrides, and which physical-clue fallbacks are released. |
| `journey/shared` | read; five narrow transitions | Shared flags and the Network contributor ids. See below. |
| `answers/{step}` | nothing | Read by the rules only. Organizer can read. |
| `overrideAttempts/{teamId}` | nothing | Organizer-readable submitted verdict, written atomically with the release. |
| `organizer/assignment` | read | The Ghost team's id. See "Why the Ghost assignment is readable" below. |
| `organizer/*` (everything else) | nothing | Private organizer data. |
| `finale/winner` | read; create once | First valid Last Ticket submission wins the create; see below. |

Organizers are users whose token has the custom claim `organizer: true` (set by the seed script). The seed script itself uses the Admin SDK, which bypasses the rules.

## `teamState/{teamId}`

One document holds a whole team, so loading the game costs one read.

| Field | Meaning |
|---|---|
| `teamId`, `teamName`, `teamNumber`, `origin`, `ticket` | Identity and printed ticket details |
| `ticketClue` | Assigned location puzzle id; required for a playable ticket hunt |
| `active` | Inactive teams cannot be joined or changed by devices |
| `assignedUids` | Up to three device uids |
| `solved` | Completed steps. A prefix of the step order, except the Last Ticket may follow Ghost Station directly after the case release. |
| `stepTimes` | Server time per step. `stepTimes['last-ticket']` is the finish time |
| `attempts` | Wrong guesses before each solve (counted by the app, not enforced) |
| `answerCheck` | The last submitted answer, kept because the rules need it in the same write |
| `hints` | `{ total, byStep }` |
| `lastSeenAt` | Server time of the last sign-in |

Step order: `prologue, envelope, ticket, origin, vanishing, bombay, missing-coach, ghost-station, last-ticket`. The legacy `network` step may still occur between the last two for existing progress, but is no longer required. Every team must separately clear the Junction. `teamState/{teamId}.junctionComplete` records its own clearance; `junctionCheck` carries the combined order checked against `answers/junction`. Missing clearance on legacy documents means incomplete, except that navigation preserves teams already past `vanishing`.

### What a team may write

Exactly four kinds of update are allowed. Anything else is refused.

| Update | Conditions |
|---|---|
| **Join a device** | Adds only its own uid, at most three devices, optionally stamps `lastSeenAt` with server time. Nothing else changes. |
| **Solve the next step** | The team is a member; the new `solved` is the old list plus exactly the next step; `stepTimes.<step>` equals server time; the step is open (see release times); any shared condition holds; the answer matches (except ticket, which is an acknowledgement). |
| **Take a hint** | One hint, for the step the team is on; at most 3 per step and 12 per team. |
| **Clear the Junction** | Active member, origin solved, Junction released, correct combined order. Changes only `junctionComplete` and `junctionCheck`; cannot clear another team. |

The app sends a solve as `{ solved: arrayUnion(step), 'stepTimes.<step>': serverTimestamp(), answerCheck: { step, value } }`. No read is needed first.

### Physical-clue fallbacks

Every physical clue has a digital fallback (spec §16), for when it is damaged, missing, or found too early. The fallback's content ships in the bundle (`src/game/fallbacks.ts`), the same as hint text: it is public, not a secret, so no rule change is needed to show it. It only appears once the organizer has released it.

The ticket check-in code is an exception: it must not be added to public fallback content. If a ticket is missing or inaccessible, the organizer supplies the team's code from the private seed manifest.

`config/main.fallbacks` is a list of released fallback ids, written the same way as `opened` and `held` (an array the organizer writes with `arrayUnion`, that every signed-in team can read). A team only sees a released fallback after its next refresh or sign-in, because `config/main` has no live listener.

### Release times and shared conditions

A step opens when its release key is open: `held` beats `opened` beats the clock, and a key with no time set stays closed. The envelope and ticket follow the Prologue's time; the Last Ticket has no schedule.

| Step | Also needs |
|---|---|
| `vanishing` | This team's `junctionComplete == true`; legacy shared clearance is ignored |
| `network` | `journey/shared.ghost.reversed` |
| `last-ticket` | `journey/shared.ghost.reversed` |

## Read cost

Rules read other documents with `get()`, and each is billed as a read. The app cannot see those, so the budget in `src/game/readBudget.ts` declares them, and `tests/rulesMirror.test.ts` fails if the declaration and `firestore.rules` ever disagree.

| Action | Direct reads | Rule reads | Writes |
|---|---|---|---|
| Sign in, including connection warm-up (schedule warm-up, key, team, fresh schedule) | 4 | 0 | 1 |
| Refresh before Puzzle 1 is solved (team, schedule) | 2 | 0 | 0 |
| Refresh after Puzzle 1 (adds the shared journey) | 3 | 0 | 0 |
| Load only the shared journey, after solving Puzzle 1 | 1 | 0 | 0 |
| Take a hint | 0 | 0 | 1 |
| Ticket acknowledgement | 0 | 1 (schedule) | 1 |
| Envelope check-in | 0 | 2 (schedule and team-specific answer) | 1 |
| Solve a step (schedule, answer) | 0 | 2 | 1 |
| Junction order (schedule and combined answer) | 0 | 2 | 1 |
| Puzzle 3 (schedule, answer; clearance is in the existing team document) | 0 | 2 | 1 |
| Brutal 1 (schedule, shared journey, answer) | 0 | 3 | 1 |
| Last Ticket (shared journey, answer; it has no schedule) | 0 | 2 | 1 |
| A wrong answer | 0 | as for a solve, worst case | 1 |
| Show a reward (the team, then the reward) | 1 | 1 | 0 |
| A live listener | 1 per document delivered, including the first | 0 | 0 |

A team that solves every step once costs 21 rule reads. Each network contribution additionally costs 2 rule reads (team state and Ghost assignment). Checks run in order and stop at the first failure, so a step that is not open yet costs 1; the table gives the worst case, which is what the counter records.

### Keeping to the budget

- The `/home` passenger hub derives its route, ticket and hint balance from already-loaded state.
  It adds no automatic reads or listeners. Opening the earned origin-clue locker reads only
  `rewards/origin` (one direct read and one rule read), once per home-page visit on explicit action.
  Its manual Refresh journey button uses the normal early/later refresh budget above.
- `src/firebase/counted.ts` is the only code that reads or writes Firestore documents. `npm run check:reads` (part of `npm run check`) fails if any other file imports `getDoc`, `getDocs`, `onSnapshot`, `updateDoc`, `setDoc`, `runTransaction` and the like.
- `src/firebase/readCounter.ts` counts every operation. In development, `window.readCounts.snapshot()` shows this page's cost, `window.readCounts.session()` the tab's cost across refreshes, and `window.readCounts.reset()` starts again. The dev panel (bottom right, "Read budget") and the style guide show the same figures with the whole-event estimate.
- `emulator-tests/budget.test.ts` runs the real app code against the emulator and fails if any action costs more than its budget. It was checked by adding four deliberate mistakes (an extra read at sign-in, the shared journey read too early, a read-back after a solve, undeclared rule reads); the tests caught each one.
- The estimate for 15 teams is about 8,500 reads in total (`estimateEvent`), against a target of 15,000 and the free limit of 50,000. The free quota resets at midnight Pacific time, which is 13:30 IST in December (`nextQuotaReset`).
## `journey/shared`: the shared-journey transitions

`journey/shared` is organizer-write by default. Narrow exceptions let a team make a scoped transition; the acting team's id travels in the write so the rule can check membership and progress.

`network.contributors` is an atomic array of distinct team ids. The client derives completion from its length (2 or more); `network.complete` is not written or trusted. This makes concurrent contributions safe without a read-modify-write transaction.

| Function | Who | Precondition | Effect |
|---|---|---|---|
| `verifyingOwnOrigin()` | Any team | Has solved `origin` | `origins.<itsOrigin>.verified = true` |
| `revealingGhost()` | Any team | Has solved `ghost-station`; `ghost.revealed == false` | `ghost.revealed = true`, `ghost.teamId` copied from `organizer/assignment.ghostTeamId` |
| `markingOverrideReady()` | Active assigned Ghost team | Ghost Station solved and reveal complete | `ghost.ready = true` |
| `reversingOverride()` | Active assigned Ghost team | Ghost ready, not yet released, and private verdict hashes to `answers/override` | Atomically records the private attempt and sets `ghost.reversed = true` |
| `completingNetwork()` | Any non-Ghost team | Legacy transition after release | Records a legacy contribution; it is not required for the Last Ticket. |

### Why the Ghost assignment is readable

`revealingGhost()` has to write the real `ghost.teamId`, not a value the triggering client invented, but a rule can only validate a write, it cannot fabricate one: the value has to come from the client. There are no Cloud Functions in this project, so the client has to read `organizer/assignment.ghostTeamId` itself before sending it, which is why that one document (not the rest of `organizer/*`) is readable by any signed-in team. This costs no secrecy beyond what the reveal screen shows everyone anyway at the same moment; only the write stays rule-checked, so a team can read the value but still cannot set `ghost.teamId` to anything else, or trigger the reveal before it has actually solved the Ghost Station.

### `finale/winner`

Team-writable, but only as a `create`: `claimingVictory()` requires `last-ticket` solved and an exact three-field shape (`teamId`, `teamName`, `finishedAt == request.time`). Firestore's own create semantics (the document must not already exist) turn the first valid submission into the only winner; every later `create` fails on its own, with no transaction needed. Every other finale document stays organizer-write only.

## Known limits

- A player who scripts guesses can burn the daily read quota. The app limits the rate of honest guesses; a determined cheater is a risk we accept for an internal event.
- Hint text ships in the app. Only the hint counters are enforced.
- Anonymous auth uids are per browser profile. A player who clears their browser data signs in again as a new device and uses one of the three slots.
- The case text ships in the client bundle. The interface hides it from other teams, but downloaded assets are not a confidentiality boundary.
