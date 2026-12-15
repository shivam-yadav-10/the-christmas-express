# The Christmas Express — Implementation Plan

> Source spec: [`the-christmas-express-development-spec.md`](./the-christmas-express-development-spec.md)
> Reference codebase: The Lost Light (`C:\Codebase\sfmc-marketing\diwali-scavenger-hunt`)
> Event: one afternoon in December 2026, 12:30 IST onward

## 1. Problem Statement

Build a desktop-first, story-led web app for the GTCI Christmas scavenger hunt. It serves about 15 teams of 3–5 players and five origins. The game runs from the Prologue through six puzzles and two brutal challenges to the finale. Progress is persisted per team, a hidden Ghost Passenger team is assigned, and physical envelopes and tickets carry through to the end. The build starts in an empty repo.

## 2. Requirements

| Area | Decision |
|---|---|
| Codebase | Port only the generic infrastructure from The Lost Light. Leave behind the Diwali puzzles and art, `.env` files, answer keys, private rosters, `node_modules`, `dist` and `.git`. |
| Stack | React 18, TypeScript, Vite, Tailwind, `HashRouter`, Firebase Anonymous Auth and Firestore called directly from the browser, deployed on GitHub Pages. |
| Firebase projects | A new event Firebase project and a new GitHub Pages repo, plus a separate test project and the Firebase emulator for development. Config values are placeholders until supplied. |
| Security | Answers are checked by the database itself: Firestore rules compare a salted SHA-256 of the submitted answer with hashes in a collection teams cannot read, so a step cannot be marked solved without the right answer and no answer can be downloaded. Rules also enforce step order, server timestamps, release times, shared conditions, the device limit and the hint limits. Verified with emulator tests (see `docs/data-model.md`). Remaining limits are listed in the risks. |
| Organizer tooling | Designed fresh. An Admin page behind an organizer allowlist, plus a Node + Admin SDK seed script that reads private files kept outside git. The Express/SQLite backend is dropped. |
| Read budget | Stay well under 50,000 reads for about 15 teams on the free plan, with no billing safety net. Design target: at most 15k reads in total. |
| Quota window | The Firestore free quota resets at midnight Pacific time, which is **13:30 IST** in December. |
| Unlocks | Release times combined with progress gates. A stage opens only when its release time has passed **and** the team has solved the stage before it. The organizer can release or delay any stage from Admin. Brutal 2 has no release time and opens on progress only. |
| Content | No invented office locations, team names, clue placements or secrets. Undecided values use `PLACEHOLDER`. |
| Accessibility and audio | Reduced-motion mode. Colour is never the only signal. Audio is off by default and never needed to solve a puzzle. |

### Event schedule (IST)

| Release | Stage | Expected play time |
|---|---|---:|
| 12:30 | Prologue + envelope hunt | 8–10 min |
| 12:50 | Puzzle 1: The Five Departures | 15–20 min |
| 13:10 | Puzzle 2: The Junction | 15–20 min |
| 13:30 | Puzzle 3: The Vanishing Destination (quota resets) | 15–20 min |
| 13:50 | Puzzle 4: The Bombay Diversion | 15–20 min |
| 14:10 | Puzzle 5: The Missing Coach | 20–25 min |
| 14:30 | Puzzle 6: The Ghost Station and the Ghost reveal | 20 min |
| 14:50 | Brutal 1: The Great Indian Railway Network + Ghost redemption | 30–40 min |
| Progress only | Brutal 2: The Last Ticket | 25–35 min |
| ~15:45–16:15 | Finale | 5–10 min |

## 3. Background (findings from The Lost Light)

Lost Light patterns to port:

- **Login:** hashed `teamKeyClaims` lookup, with a three-device cap enforced in a transaction.
- **Progress:** transactional progress and hint updates.
- **Answer helpers:** the `gameCrypto` functions for normalizing and SHA-256 hashing answers.
- **Release timing:** the `gameClock`, the waiting room and the one-shot release-refresh pattern.
- **Loading:** lazy-loaded routes and `sessionStorage` content caching.
- **Read counter:** the development-only read counter (`window.lostlightReadCounts`).
- **Admin:** a separate Firebase app instance for organizer use.
- **Deploy:** the GitHub Pages workflow.

Lost Light used about 12.5k reads for 12 teams, with about 4.5k of them before the 13:30 IST reset.

Lost Light differs in two ways that matter here:

- **Gating:** Lost Light gated puzzles on the clock only. This game combines release times with progress gates.
- **Realtime listeners:** Lost Light used none. This game needs bounded listeners on one small shared document for the Junction and the Network.

## 4. Read-Optimized Design

1. **Public content ships in the JS bundle.** Story copy, clues and hints are typed config files. Firestore holds only answer hashes and state.
2. **One mutable `teamState/{teamId}` document per team.** It holds stage, solves, attempts, hint counts, collected metadata and flags. A full load costs 1 read.
3. **Answers checked by the rules.** The app sends the normalized answer inside the write that marks the step solved. The rules read `answers/{step}` (which the browser cannot read) and compare hashes. A solve is one write with no read first, and costs 2 to 3 rule reads; a wrong guess costs up to the same.
4. **Attempt cooldown runs on the client.** It only slows honest players; the attempt count is saved with the solve. A scripted spammer could burn reads, which is an accepted risk.
5. **Hints cost 1 write and no reads.** Hint text comes from the bundle (not secret); the rules enforce the counters, 3 per step and 12 per team.
6. **One shared document, `journey/shared`.** It holds origin outputs, Junction inputs, Network fragments and the Ghost reversal. Writes use field-path updates with no read first. A listener is attached only while the Junction, Arrival or Network page is open, and it is detached when the user leaves.
7. **Release times live in the config document that is already loaded.** Countdowns run locally, and one refresh runs when a release time is reached.
8. **Admin refreshes are manual only.** Each refresh costs about 15 reads. There is no polling.
9. **Per-action budget tests run on the emulator.** Limits: login ≤ 3, reload ≤ 2, solve ≤ 2, hint ≤ 2.

### Read estimate (15 teams, 3 devices each, 10 reloads per device)

| Item | Reads |
|---|---:|
| Login | ~90 |
| Reloads | ~900 |
| Rewards shown (2 each) | ~270 |
| Solves (2 to 3 rule reads each) | ~365 |
| Wrong guesses (about 4 per step) | ~1,350 |
| Live listeners (Junction + Network, worst case) | ~5,000 |
| Admin refreshes | ~1,000 |
| Finale and results | ~850 |
| **Total** | **~9.8k** (about 20k with 2× padding) |

### Quota windows

- **Window 1 (12:30–13:30 IST):** the Prologue, Puzzle 1 and the Junction, about 4–5k reads. This window uses the remainder of the previous Pacific day's quota, so **nothing may run against the production project that morning**.
- **Window 2 (after 13:30 IST):** everything else, on a fresh 50k.

## 5. Visual Design, Animation and Units

The game must look beautiful, with a clear Christmas theme and high-quality animation. These rules apply to every task.

### 5.1 Art direction: premium Christmas on Indian Railways

The spec (§18) asks for railway nostalgia combined with a premium Christmas mystery, and it rules out generic Santa graphics, cartoon trains, clip art and heavy snow. Christmas therefore lives inside the railway world:

- **Lights:** warm fairy lights strung along platform canopies, signal gantries and coach windows.
- **Decorations:** wreaths on the station clock, holly and pine on platform signs, a brass star on the locomotive.
- **Ticket finish:** gold-ribbon and wax-seal details on tickets, envelopes and Package 1225-XMAS.
- **Lamp glow:** a soft halo around lamps and signals against the midnight navy base.
- **Snow:** gentle, sparse snowfall in a few outdoor scenes only (platform opener, Ghost Station, finale). It is never constant.
- **Christmas red:** the railway red doubles as the Christmas red. Each screen keeps a restrained palette of navy, red, gold, signal green and parchment cream.

**Typography (self-hosted via Fontsource, so no font requests at runtime):**

| Role | Font |
|---|---|
| Display serif for titles and announcements | Cormorant Garamond or Playfair Display |
| Body | Manrope |
| Monospaced split-flap/LED face for departure boards and logs | JetBrains Mono or a similar face |

The final choice is confirmed in Task 2.

### 5.2 Animation standards

- **Libraries:**
  - **[Motion for React](https://motion.dev/docs/react)** (`motion`, imported from `motion/react`) handles UI transitions, page transitions, layout animation and gestures.
  - **[GSAP](https://gsap.com/)** (`gsap`) handles cinematic timelines. All plugins, including SplitText, DrawSVG, MorphSVG and MotionPath, are free for commercial use [since GSAP 3.13](https://gsap.com/blog/3-13/).
  - **Custom `<canvas>` effects** handle particles (snow, light sparkle, finale), following Lost Light's 30 FPS-capped fireworks pattern. No particle library is used.
- **Performance:**
  - Animate only `transform` and `opacity` (plus filter/clip-path where it stays smooth).
  - Target 60 FPS on a typical office laptop.
  - GSAP and scene assets are lazy-loaded per route, so the landing page stays light.
  - Canvas effects pause in hidden tabs.
- **Motion tokens:** durations, easings and staggers are defined once in the theme and reused (for example `--ease-signal`, `--dur-flip`, `--dur-scene`).
- **Cinematics stay out of the way:**
  - Every cinematic sequence is skippable.
  - Puzzle inputs are never blocked for more than about 1 second.
  - Story text appears in short beats, never as dense paragraphs.
- **Reduced motion:** every animation has a reduced-motion version (instant or a simple fade), driven by `prefers-reduced-motion` plus the in-app setting.
- **Read cost:** animations never trigger Firestore reads or writes.

**Key animated set pieces:**

| Scene | Animation |
|---|---|
| Prologue platform | Frozen clock hands, flickering departure board, lamp glow, sparse snow, distant train headlight |
| Departure boards | Split-flap character flips (GSAP stagger) |
| Ticket reveal | Envelope opening, ticket slide-out, punch holes appearing, stamp landing with a slight bounce |
| Origin travel | Train moving along an SVG route path (MotionPath) while the line draws in (DrawSVG) |
| Junction | Five route lines merging into one, signal `RED -> YELLOW -> GREEN`, departure board updating |
| Train interior | Parallax landscape outside the windows, swaying luggage tags, a ticking clock |
| Puzzle 3 | Destination display glitch, `DIVERTED` extraction, a brief X-7 signal flicker |
| Puzzle 5 | Train jolt (screen shake with reduced-motion fallback), X-7 decoupling and drifting away |
| Ghost Station | Fog layers, a flickering `NO SERVICE SINCE 1997` sign, X-7 on the siding |
| Ghost reveal | Ticket scan, `MATCH FOUND`, a calm warm transition into the redemption message |
| Network | India network map lighting route by route, converging on GTCI |
| Finale | Blackout, whistle, signal sequence, every station illuminating, the package opening to reveal team names, gentle snow and fairy lights |

### 5.3 Units: rem, never px

- **All CSS lengths use `rem`.** Percentages, `vw`/`vh`/`dvh`, unitless line-heights and `em` for text-relative spacing inside a component are also allowed. `px` is not allowed in CSS, Tailwind classes or inline styles.
- **Tailwind config overrides the px defaults:**
  - Border width default becomes `0.0625rem`.
  - Ring and outline widths are set in rem.
  - Breakpoints are set in rem (for example `40rem`, `48rem`, `64rem`, `80rem`).
  - Blur and shadow scales are set in rem.
  - The `*-px` utilities and arbitrary `[..px]` values are banned.
- **Animation values:** GSAP and Motion values use rem strings (for example `x: '2rem'`) or percentages. Where a library needs a number, a shared `rem()` helper converts from the root font size.
- **Unavoidable pixel contexts:** canvas backing-store sizes, SVG `viewBox` coordinates (which are unitless) and intrinsic image dimensions. Canvas code derives its sizes from rem through the helper.
- **Enforcement:**
  - Stylelint `unit-disallowed-list: ["px"]` on CSS.
  - A `check:units` script that fails CI on `px` in `src/**/*.{ts,tsx,css}`, with an allowlist for the canvas/rem helper.

### 5.4 Libraries and assets the user provides

**Libraries (installed in Task 1, reply with any objection):**

| Package | Purpose |
|---|---|
| `motion` | UI and page animation |
| `gsap` | Cinematic timelines and SVG plugins |
| `@fontsource-variable/manrope`, `@fontsource/cormorant-garamond` (or Playfair Display), `@fontsource-variable/jetbrains-mono` | Self-hosted fonts |
| `stylelint`, `stylelint-config-standard` | rem-only enforcement |

**Assets the user generates (an AI image tool or a designer):**

The build ships with coded SVG placeholders and swaps in the real art when it arrives. The plan includes `docs/asset-brief.md` with one ready-to-use prompt per asset, plus the size, format and style notes. The asset list:

| Asset | Format | Notes |
|---|---|---|
| Night railway platform (Prologue backdrop) | WebP/AVIF, 2560×1440 plus a mobile crop | Fairy lights on the canopy, station clock with a wreath, no people |
| Christmas Express 1225 locomotive and coaches (exterior) | WebP with transparency or layered PNG | Realistic, not cartoon. Brass star and garland |
| Train interior (coach view) | WebP, layered for parallax (window, interior, foreground) | Warm lamps, luggage racks, decorations |
| Passing landscapes (2–3 loops) | WebP, horizontally tileable | Night countryside, small towns with lights |
| Five origin vignettes | WebP | Hyderabad (Charminar arch), Mumbai (film reel / old cinema), Kolkata (bridge), Jaipur (lattice), Goa (postcard coast) |
| The Junction (unnamed station) | WebP | Foggy, multiple converging tracks |
| Coach X-7 (locked, then on a siding) | WebP | Distinct, slightly mysterious |
| Ghost Station | WebP | Abandoned platform, `NO SERVICE SINCE 1997` sign, fog |
| India network base map | SVG (coded in-house; stylised, not survey-accurate) | Routes and stations animate on top |
| Paper textures | WebP, tileable | Parchment ticket, envelope, luggage tag |
| Finale scene | WebP | GTCI platform lit up at night |
| Optional audio | OGG + MP3 | Whistle, platform ambience, signal click, flap flip, chime. Off by default |

These items are coded as SVG/CSS in-house and need no generated art: signal lamps, tickets and punch holes, stamps, split-flap boards, coach diagrams, fairy-light strings, route lines and icons.

## 6. Architecture

```mermaid
flowchart LR
  Login --> Prologue --> Envelope --> Ticket --> P1[Puzzle 1: 5 origins]
  P1 --> P2[Junction] --> P3[Puzzle 3] --> P4[Puzzle 4] --> P5[Puzzle 5] --> P6[Puzzle 6 + Ghost reveal]
  P6 --> B1[Brutal 1: Network]
  P6 --> R[Ghost redemption]
  B1 --> B2[Brutal 2: Last Ticket]
  R --> B2
  B2 --> Finale
```

### Firestore data model

| Path | Purpose | Readable by |
|---|---|---|
| `teamKeyClaims/{keyHash}` | Login lookup | Signed-in users, by exact key hash |
| `teamState/{teamId}` | All mutable team progress | Devices listed in the team's `assignedUids` |
| `answers/{step}` | Salted answer hashes, one variant per origin, team or `all` | Nobody (rules read it; organizer can) |
| `config/main` | Release times and organizer overrides | Signed-in users |
| `journey/shared` | Origin outputs, Junction, Network, reversal flag | Signed-in users |
| `organizer/*` | Ghost assignment, fallback releases, private data | Organizer allowlist only |
| `finale/winner` | First valid finish (create-only) | Signed-in users |

### Gating

A pure function, `canEnter(stage, teamState, shared, releaseTimes, now)`, drives the route guards so direct navigation can't skip stages.

### Ghost Passenger and winner

- The Ghost assignment lives in `organizer/*`. The team's ticket carries only ordinary-looking cues.
- The proof code is derived from team-specific metadata, and only its hash is stored. Guessing `GTCI` alone fails.
- `finale/winner` is created by a create-only transaction with `serverTimestamp()`.

## 7. Task Breakdown

Every task ends with all of the following passing:
- Build, typecheck and tests.
- The `check:units` and Stylelint rem checks.
- A reduced-motion version of every new animation.
- For scene tasks, the set-piece animation for that scene from the §5.2 table, built on the Task 2 primitives.

### Task 1: Scaffold the project and write the implementation map
- **Objective:** A building, deployable empty app and the Phase 1 implementation map.
- **Guidance:**
  - Set up Vite, React, TypeScript, Tailwind, `HashRouter`, Vitest and Testing Library.
  - Install the libraries in §5.4: `motion`, `gsap`, Fontsource fonts and Stylelint.
  - Configure Tailwind for rem only (§5.3). Add Stylelint `unit-disallowed-list: ["px"]` and the `check:units` script, and run both in CI.
  - Add `.env.example` with placeholder values.
  - Configure the Firebase emulator and the test project.
  - Add the GitHub Pages workflow.
  - Write `docs/implementation-map.md`, recording what was ported and what was left out.
- **Tests:** A smoke render test. `check:units` fails on a deliberate `px` fixture.
- **Demo:** `npm run dev` shows the landing page, and CI builds and enforces rem.

### Task 2: Visual system, motion system and narrative shell
- **Objective:** A beautiful themed shell, the shared animation building blocks and a placeholder route for every screen.
- **Guidance:**
  - Define the theme tokens: midnight navy, railway red, gold, signal green, parchment and metallic accents, plus glow and shadow scales in rem.
  - Define the motion tokens (durations, easings, staggers) and a `useReducedMotion` hook that combines the OS preference with the in-app setting.
  - Choose and load the fonts (§5.1).
  - Build Layout, JourneyStatusBar and SceneStage. SceneStage plays a skippable GSAP timeline with a reduced-motion fallback.
  - Build the animated primitives:
    - `SplitFlapBoard` (character flips).
    - `SignalLamp` (`RED -> YELLOW -> GREEN` with glow).
    - `TicketCard` (punch holes, stamp landing).
    - `FairyLights` (twinkling SVG string).
    - `SnowLayer` (sparse canvas snow, 30 FPS cap, paused when hidden).
    - Page transitions with Motion.
  - Add an audio toggle (off by default) and a reduced-motion setting.
  - Add placeholder routes for the 21 screens in spec §17.
- **Tests:** Component tests, audio off by default, every primitive rendering its reduced-motion version, rem checks.
- **Demo:** A `/style-guide` route (development only) shows every token and animated primitive, and all themed placeholders are navigable.

### Task 2A: Art direction and asset pipeline
- **Objective:** A clear art brief, coded placeholders and a drop-in path for the real art.
- **Guidance:**
  - Write `docs/asset-brief.md` with one generation prompt per asset in §5.4, plus the size, format, palette and "avoid" notes from spec §18.
  - Create coded SVG/CSS placeholders in the same aspect ratios so layouts don't shift when real art arrives.
  - Add an `assets/` manifest (typed) mapping asset IDs to files, with responsive `srcset` (WebP/AVIF) and lazy loading.
  - Build the SVG India network base map and the route-line system.
  - **User action:** generate the raster assets from the brief and drop them into `assets/`. Each swap needs only a manifest entry.
- **Tests:** The manifest has no missing files. Images have `alt` text or are marked decorative.
- **Demo:** Replace one placeholder with a real image by adding a file and a manifest entry.

### Task 3: Game model, gating and rules
- **Objective:** A core that is tested without any UI.
- **Guidance:**
  - Define types for `teamState`, `journey/shared`, the answer documents and `config/main`.
  - Create the puzzle config schema and a placeholder registry.
  - Port the normalize and hash helpers.
  - Write `canEnter`, covering release times and prerequisites.
  - Draft `firestore.rules`.
  - Rules verify answer hashes (confirmed on the emulator: `hashing.sha256` works, and the answers collection stays unreadable). Mutation-test the rules.
- **Tests:** Gating unit tests covering skips, early access before a release time and Brutal 2 opening on progress only. Rules tests on the emulator.
- **Demo:** Tests show direct jumps and early access being blocked.

### Task 4: Firebase services, login and one-document load
- **Objective:** A team can log in and keep its progress across a refresh, within budget.
- **Guidance:**
  - Port Firebase init, anonymous auth, the key-claim login and the device cap.
  - Load `teamState` in one read.
  - Join a team with a rule-checked update (no read first), then load `teamState` once. No answer cache is needed.
  - Add the client-side attempt cooldown.
  - Add the route guards.
- **Tests:** Emulator tests for login, the device limit and refresh persistence.
- **Demo:** Log in, advance a stub stage, refresh, and land back in the same place.

### Task 5: Read-budget instrumentation
- **Objective:** Enforce the read budget.
- **Guidance:**
  - Port the development read counter.
  - Add per-action budget tests that fail when a budget is exceeded.
  - Add a read-estimate panel to the Admin page.
- **Tests:** The budget tests themselves.
- **Demo:** `window.readCounts.snapshot()` after a login and a reload shows reads within budget.

### Task 6: Organizer tooling foundation
- **Objective:** Seed data and the Admin shell.
- **Guidance:**
  - Write a seed script that reads private roster, answer and schedule files from outside the repo and writes hashed data. Use fake fixtures for tests.
  - Build an allowlisted Admin page with a manual-refresh team overview.
- **Tests:** Seed script tests with fixtures, Admin access control.
- **Demo:** Seed 15 fake teams and see them in Admin.

### Task 7: Prologue, envelope instruction and ticket reveal
- **Objective:** The first vertical slice.
- **Guidance:**
  - Build the platform scene and the easy decode puzzle that resolves to `CHRISTMAS`.
  - Show the envelope instruction only after the Prologue is solved.
  - Build the ticket reveal with the assigned origin and "KEEP THIS TICKET".
- **Tests:** The envelope screen is gated, and ticket data renders per team.
- **Demo:** Login, then Prologue, envelope instruction and ticket reveal.

### Task 8: Puzzle primitives, hints and physical-clue fallback
- **Objective:** Reusable pieces for every later puzzle.
- **Guidance:**
  - Build PuzzleShell and AnswerForm.
  - Build HintSection, with hint text in the bundle and hint counts in `teamState`.
  - Add organizer-released digital fallbacks for physical clues.
- **Tests:** Hint limits, fallback release, budget tests.
- **Demo:** Use a hint on a sample puzzle, then release its fallback from Admin.

### Task 9: Puzzle 1, first three origins (Hyderabad, Mumbai, Kolkata)
- **Objective:** Three origin variants working end to end.
- **Guidance:**
  - Build the departure board, time sequence and mirrored ticket variants.
  - Write each verified output into the origins map in `journey/shared` with a field-path update.
  - Award the team's hidden metadata.
- **Tests:** Correct and incorrect answers per variant, metadata saved, refresh safe.
- **Demo:** Solve all three variants as different seeded teams.

### Task 10: Puzzle 1, last two origins (Jaipur, Goa) and the travel animation
- **Objective:** All five origins, with the transition toward the Junction.
- **Guidance:** Build the signal lever and wave-ordering variants. Add a travel animation with a reduced-motion version.
- **Tests:** Jaipur and Goa validation, and the same stage order for all five origins.
- **Demo:** All five origins reach "Travel to the Junction".

### Task 11: Puzzle 2, The Junction
- **Objective:** A collaborative console that works across sessions.
- **Guidance:**
  - Build an arrival board that shows origin status only, using a listener on `journey/shared` that is detached when the page closes.
  - Add the five control inputs and the ticket-letter layer that spells `ENTER`.
  - Show "AUTHORIZATION INCOMPLETE" until both layers pass.
  - Add the signal animation.
  - Add an organizer force-release for a missing origin.
- **Tests:** A multi-session emulator test, a missing origin blocking progress until force-released, the listener read budget.
- **Demo:** Several browsers complete the Junction together.

### Task 12: Release times and waiting room
- **Objective:** Unlocks that combine release times and progress, matching the schedule.
- **Guidance:**
  - Port `gameClock` and the waiting room.
  - Read release times from `config/main`. Run the countdown locally, with one refresh when a release time is reached.
  - Add Admin controls to release or delay a stage.
  - Apply release times to the Prologue through Brutal 1, with Brutal 2 on progress only.
  - Seed the December schedule with a placeholder date.
- **Tests:** Before and after a release time, a solved prerequisite with a future release time, an Admin override, 0 reads during the countdown.
- **Demo:** Simulated times unlock stages on schedule.

### Task 13: Shared train UI and Puzzle 3 (The Vanishing Destination)
- **Objective:** The train dashboard and the route-manifest puzzle.
- **Guidance:**
  - Build the train interior with a locked Coach X-7 and the destination-display error.
  - Build the route-manifest puzzle that extracts `DIVERTED`.
  - Add the diversion reveal and the X-7 signal flash.
- **Tests:** The diversion reveal appears only after Puzzle 3, and X-7 stays locked.
- **Demo:** Complete the Junction, enter the train and see the diversion.

### Task 14: Puzzle 4 (The Bombay Diversion)
- **Objective:** The 20:47 evidence investigation.
- **Guidance:**
  - Build the poster and advert evidence with placeholder assets, resolving to `MUMBAI`. No Bollywood trivia required.
  - Build the control log and the lost-property QR page.
  - Show the four credentials plus the brief "UNKNOWN PASSENGER" flicker.
- **Tests:** The evidence ties back to the 20:47 timestamp, and the flicker leaves no readable state.
- **Demo:** Solve Puzzle 4 and read the control log.

### Task 15: Puzzle 5 (The Missing Coach)
- **Objective:** The logic grid and the X-7 disconnect.
- **Guidance:**
  - Build a reusable LogicGrid component.
  - Build the jolt scene where X-7 disconnects.
  - Show the beacon changing the route.
  - Save the deductions.
- **Tests:** Grid validation, and X-7 disappearing only at this puzzle.
- **Demo:** Solve the grid and follow the beacon.

### Task 16: Ghost Passenger assignment and subtle early cues
- **Objective:** The hidden role, in place before Puzzle 6.
- **Guidance:**
  - Add an Admin action to assign the Ghost team, with a random-eligible helper.
  - Add only subtle cues: the "REPLACEMENT TRAVEL DOCUMENTS" ticket text, the brief "SECONDARY AUTHORIZATION ACCEPTED" message and a silent flag at the Junction.
  - Never store the role as an obvious field on a team-readable document.
- **Tests:** Rules tests show non-organizers can't read the assignment, and the cues don't reveal the role.
- **Demo:** Assign a Ghost team and see only the subtle cues in its game.

### Task 17: Puzzle 6 (The Ghost Station) and the simultaneous reveal
- **Objective:** The ticket reconstruction and the reveal.
- **Guidance:**
  - Build a ticket-archive puzzle using the accumulated metadata.
  - Most teams unlock archive sections. The Ghost team gets the "WELCOME BACK" match.
  - Show the reveal at the same moment for everyone, using the non-saboteur wording from the spec.
  - Show the package manifest.
- **Tests:** No early reveal and no repeat reveal.
- **Demo:** A full reveal across two sessions.

### Task 18: Ghost redemption (Reverse the Override)
- **Objective:** The Ghost team's private challenge.
- **Guidance:** Build a private puzzle using the cancellation sequence on the Ghost team's ticket. Write its result into `journey/shared`. The team stays fully eligible to win.
- **Tests:** The reversal is required for the Network, and the team can still reach the final.
- **Demo:** The Ghost team completes the reversal.

### Task 19: Brutal Challenge 1 (The Great Indian Railway Network)
- **Objective:** A multi-team reconstruction.
- **Guidance:**
  - Combine per-team encrypted fragments through `journey/shared`, with a listener only on this page.
  - Require a quorum of teams plus the reversal, and tolerate absent teams.
  - Reveal the network converging on `GTCI`.
- **Tests:** One team alone can't complete it, it can't complete without the reversal, and the read budget holds.
- **Demo:** Several sessions rebuild the network.

### Task 20: Brutal Challenge 2 (The Last Ticket) and winner recording
- **Objective:** The final vault.
- **Guidance:**
  - Build two fields: the destination and the team-specific proof code.
  - Create `finale/winner` in a create-only transaction with a server timestamp, and record a per-team finish order.
- **Tests:** `GTCI` alone fails. A proof code works only for its own team. Two concurrent submissions produce one winner.
- **Demo:** Two teams race and only one is recorded first.

### Task 21: Finale and results
- **Objective:** The ending.
- **Guidance:**
  - Build the dark scene, signal sequence, announcement, network illumination and final message.
  - Show the final team ticket and the Ghost team's "ROUTE RESTORERS" resolution.
  - Build a results page with finish order.
- **Tests:** Only completed teams can open the finale.
- **Demo:** The ending for a normal team and for the Ghost team.

### Task 22: Hardening, accessibility, end-to-end rehearsal and runbook
- **Objective:** Meet the spec §22 checklist and the §23 Definition of Done.
- **Guidance:**
  - Tighten the rules.
  - Check direct-navigation skips, mobile and desktop layouts, contrast and waiting-state copy.
  - Script an end-to-end run of all five origins plus the Ghost path on the test project.
  - Write `docs/event-runbook.md`, covering:
    - The 12:30 IST start and the 13:30 IST quota reset.
    - No use of the production project on the morning of the event.
    - Hourly checks of the Firebase usage dashboard.
    - Fallback and force-release procedures.
- **Tests:** The full end-to-end run and the spec checklist.
- **Demo:** A test team plays from login to arrival, with refreshes and fallbacks exercised.

## 8. Risks and Open Items

- **Puzzle content is incomplete.** The decode puzzle, route manifest, logic grid, Network fragments and proof-code formula are only partly specified, so they start as `PLACEHOLDER`.
- **Visual quality depends on generated art.** The coded placeholders are presentable, but the full look needs the raster assets in §5.4. Generate them early so they can be swapped in during the puzzle tasks.
- **Animation weight.** GSAP timelines, canvas effects and large images can stutter on older office laptops. Lazy-loading per route, the 30 FPS cap on canvas, and AVIF/WebP with `srcset` keep this in check. Test on the oldest laptop that will be used at the event.
- **Physical assets are outside the build.** Envelopes, tickets and posters must be designed and printed separately.
- **The Junction falls in Window 1 (13:10 IST).** The estimated 4–5k reads there is safe only if nothing else uses the production project that morning.
- **Answers are enforced by the database, but some limits remain.** A player who scripts guesses can burn the daily read quota (each wrong guess costs up to 3 reads). Hint text is in the app. Rewards and answers are not exposed. The Ghost cues in the player's own ticket content can still be noticed by a determined player.
- **There is no billing safety net.** If reads run out, the game stops until the next reset. The budget tests and hourly usage checks are the safeguards.
