# Implementation Map (Phase 1)

This is the Phase 1 map that spec §21 asks for. The Christmas Express repo started empty except for the spec. Its infrastructure is ported selectively from The Lost Light (`C:\Codebase\sfmc-marketing\diwali-scavenger-hunt`). See [`../implementation.md`](../implementation.md) for the full plan.

## Lost Light architecture (reference)

### Shared visual conventions

- `JourneyHeader` owns passenger branding and return navigation; home supplies its settings/logout controls.
- `PageHeading` owns standard title/kicker typography. Bespoke cinematic titles and recovered paper/book layouts retain their own composition.
- `src/theme/journey.css` is the shared source for UI fonts (also referenced by Tailwind), warm-gold primary actions, focus/disabled states and dark hint cards, including the live iframe puzzles. Existing action class names are compatibility aliases; use `btn-primary` for new actions.
- `ArtVideoBackground` owns looping artwork, reduced-motion fallback and accessible playback-error notices. `SceneBackdrop` adds fixed page layering and a readability shade.
- `PlatformVideo` and the arrival/departure films share a readiness fade: artwork stays covered until the first playing frame instead of flashing before video. Decorative loops fall back with a visible notice after 15 seconds without playback; reduced motion retains immediate still artwork.
- Completed-puzzle map links use `/home?map=open`. Home unfolds the shared map and consumes the query flag, so folding it does not immediately reopen it or fetch more progress.
- Login reuses `SplitFlapBoard` in `LoginDepartureBoard` over the landing page's `PlatformBackdrop`: pending messages cycle until authentication and progress loading finish, success fades into the next route, and failure glitches before restoring the key, error and input focus. Reduced motion skips the animated delay.
- The Prologue keeps a single dispatch and clock clue above a wheel/decoded-strip layout. Every dial starts scrambled, with mixed shortest-turn directions; the decoded strip fills the read-only boarding slip automatically. The three-letter clock cipher and server-checked answer are unchanged.
- Prologue completion uses the shared route veil: the entire scene fades under cover while Home's module loads, then Home opens at the top and fades in. Reduced motion navigates immediately; failed destination preparation is logged and handed to normal route recovery.
- Home's lower section retains its existing width and arranges four compact tiles in equal desktop columns, two on tablets and one on phones. The map unfolds as before; the passenger slip unfolds into a full-screen modal with Escape/outside-click folding, focus restoration and reduced-motion support. Ticket details remain hidden until envelope check-in. Hints are static and the entire trailer tile replays the opening, returning to Home. Neither opening the slip nor the map adds reads; the obsolete evidence locker is removed.
- Home's hero uses one short headline, the team welcome and a primary action naming the next chapter (or its held departure). Redundant taglines and the separate chapter row are removed. The persistent jukebox floats in the bottom-left corner on Home and puzzle screens; playback and panel state survive navigation.
- The Vanishing Destination route manifest keeps the stations, times, directions and extracted stamps intact while using compact labels and a four-value status display. Filed slips remain readable, and hints are disclosed only after opening the hint control; previously purchased hints open by default.
- Deployment test suites are temporarily PR-only in `deploy-pages.yml`. Push/manual releases retain production typechecking, style, rem/read-discipline checks, media budgets and bundle budgets. Restore the test steps for all events when the temporary speed-up ends.
- Junction clearance is per team, not global. The arrival button leads an uncleared team to its console even if a legacy shared flag is set; only a server-validated order updates that team's `junctionComplete`. Existing teams already beyond the Junction keep their progress. Deploy `firestore.rules` alongside this release.
- `liveSrcdoc` injects the shared theme and self-hosted fonts into final puzzles. Live-only styling hides duplicate preview chrome; host motion changes are synchronized without rebuilding the document.
- `/style-guide` shows the shared navigation, typography and control states in development.
- `SplitFlapBoard` keeps long rows in a keyboard-scrollable region instead of widening mobile pages.

### JavaScript delivery

- Landing and login stay eager; 22 later screens use route-level `React.lazy` imports. The shared loading screen covers downloads, and `RouteLoadBoundary` provides explicit reload/platform recovery for failed or stale chunks.
- Completed-puzzle replays load their boarding, departure and Ghost Station films only when opened. Settings, game state, ambience and jukebox providers remain outside route suspense and are not remounted by downloads.
- Vite emits a production manifest. After `npm run build`, run `npm run check:bundles` to verify every lazy route remains a dynamic entry and the complete startup JavaScript graph stays below 500 KiB. Pages CI enforces this, not just individual chunk sizes. Firebase and Three.js retain their existing on-demand imports.
- The Pages-subpath build currently starts with 447.8 KiB of JavaScript across its static dependencies (143.4 KiB gzip). Later puzzle, film, Firebase and 3D chunks are excluded from that startup graph.
- Removed eleven unreachable legacy modules: the replaced network/redemption screens and letter-order widget, the old luggage control-record mini-games and solver, and unused synthesized trailer sound/SVG visuals. The live archive, luggage puzzle, legacy-route redirects, approved standalone mockups and emulator proof-code helpers are unchanged.

### GitHub Pages deployment

- Repository: `https://github.com/shivam-yadav-10/the-christmas-express`. Pushes to `main` run `.github/workflows/deploy-pages.yml`; select **GitHub Actions** as the repository's Pages source.
- The remote uses SHA-256 Git objects. Checkout sets `GIT_DEFAULT_HASH=sha256` so the runner initializes a compatible repository before fetching the event commit.
- Add the six `VITE_FIREBASE_*` configuration values from `.env.example` as repository Actions secrets. The workflow supplies `VITE_BASE` and disables Firebase emulators. Never upload service-account credentials, local environment files or the private answer key.
- Add `shivam-yadav-10.github.io` to Firebase Authentication's authorized domains and enable anonymous authentication for the live project. Deploy Firestore rules separately using authorized organizer tooling; the Pages workflow publishes only the static website.
- The checks cover unit tests, CSS/rem/read discipline, Firestore rules and emulator journeys, media budgets and JavaScript splitting. The seeded end-to-end journey now verifies that victory cannot be claimed until both the Last Ticket and Deadman's Brake are solved.

| Area | Lost Light | Christmas Express |
|---|---|---|
| Layout | `frontend/` + `backend/` packages | Single package at the repo root |
| UI | React 18, TypeScript, Vite 5, Tailwind 3, `HashRouter` | React 18, TypeScript, Vite 8, Tailwind 3 (rem-only theme), `HashRouter` |
| Auth | Firebase Anonymous Auth + hashed `teamKeyClaims` login, 3-device cap | Port (Task 4) |
| Data | Firestore from the browser, several progress docs per team | Port the pattern, with one `teamState` doc per team (Task 3) |
| Rules | Open to any signed-in user | Best-effort scoped rules (Task 3). Deny-all for now |
| Game engine | Client-side gating, answer hashing, hints | Port the hashing and hint transactions. Replace clock-only gating with release time + progress |
| Release timing | `gameClock`, waiting room, one-shot refresh | Port (Task 12) |
| Content | Firestore content docs + Express/SQLite tooling | Public content in the bundle; Firestore holds hashes and state. SQLite dropped |
| Organizer | Admin page, separate Firebase app instance | New Admin page + Admin SDK seed script (Task 6) |
| Read discipline | `lostlightReadCounts` dev counter, no polling | Port the counter, plus per-action budget tests (Task 5) |
| Deploy | GitHub Pages workflow | Ported, with typecheck, rem and test gates |

## Reused (to port in later tasks)

| Lost Light file | Purpose | Target task |
|---|---|---|
| `frontend/src/services/firebase.ts` | Firebase init with an "unconfigured" state, lazy admin app | 4 |
| `frontend/src/services/authService.ts`, `teamService.ts` | Anonymous session, key-claim login, device cap | 4 |
| `frontend/src/services/gameCrypto.ts` | `normalizeAnswer`, SHA-256 `hashText` | 3 |
| `frontend/src/services/gameRules.ts` | Hint limits, ranking | 8, 20 |
| `frontend/src/services/gameClock.ts`, `releaseRefresh.ts`, `components/WaitingRoom.tsx` | Release times, countdown, one-shot refresh | 12 |
| `frontend/src/services/sessionContent.ts`, `stableContent.ts` | Tab-scoped content cache | 4 |
| `frontend/src/services/firestoreReads.ts` | Development read counter | 5 |
| `frontend/src/components/HintSection.tsx` | Hint UI pattern | 8 |
| `frontend/src/pages/AdminPage.tsx`, `services/adminService.ts` | Organizer overview pattern | 6 |
| `frontend/src/components/FinaleFireworks.tsx` | 30 FPS-capped canvas particles pattern | 2, 21 |

## Not reused

- **Diwali content and art:** Hanoi, piano gate, lantern courtyard, Convergence cards, diya and rangoli components, and all Diwali copy.
- **Express/SQLite backend and its content scripts.**
- **Private event data and environment:** `.env` files, `ANSWER-KEY.md`, rosters, import bundles and gameplay-run IDs.
- **Generated and version-control folders:** `node_modules`, `dist` and `.git`.

## Task 1 result (this commit)

- **Vite + React + TypeScript app** at the repo root, using `HashRouter` and a configurable `VITE_BASE` for Pages.
- **rem-only Tailwind theme:** `tailwind.config.ts` converts Tailwind's pixel defaults to rem and removes the `*-px` utilities.
- **Unit checks:** `npm run check:units` and Stylelint `unit-disallowed-list: ["px"]`.
  - A test proves the checker catches a deliberate `px` fixture.
  - Tailwind's own preflight reset still emits a few pixel values. Our source and theme do not.
- **Libraries:** `motion`, `gsap`, lazy-loaded `three` for the original interactive home miniature, and self-hosted fonts (rounded Nunito headings and body text, JetBrains Mono station labels and codes).
- **Firebase emulator config:** `firebase.json` and `.firebaserc` for the `demo-christmas-express` project, run with `npm run emulators`.
  - The test and event project IDs are placeholders.
  - `firestore.rules` denies all access until Task 3.
- **CI:** `.github/workflows/deploy-pages.yml` runs `npm run check` and the build, and deploys on `main`.
- **Lazy-route tests:** navigation tests explicitly settle dynamic imports before querying the destination. Vitest uses at most two workers to avoid cold-transform and jsdom resource contention; production routes remain lazy-loaded.

## Task 2 result

- **Motion tokens:** `src/theme/motion.ts`, mirrored as CSS custom properties in `src/index.css`.
- **Settings:** `src/settings/` holds sound (off by default) and motion (`system` / `reduce` / `full`), stored in `localStorage` only (no Firestore reads). The effective reduced-motion value drives Motion's `MotionConfig` and a `data-motion` attribute that calms CSS keyframes.
- **Animated primitives** in `src/components/`:
  - `SplitFlapBoard`: CSS 3D flaps, at most 7 flips per character, staggered.
  - `SignalLamp` and `useSignalSequence`: `RED -> YELLOW -> GREEN`, with an aspect caption in text.
  - `TicketCard`: Motion slide-in, punch holes, stamp landing.
  - `FairyLights`: SVG + CSS twinkle.
  - `SnowLayer`: canvas, 30 FPS cap, paused when the tab is hidden, off in reduced motion.
  - `SceneStage`: GSAP beat timeline, skippable with a button or Esc; reduced motion shows all beats with Continue.
- **Layouts:** `GameLayout` (journey bar + settings), `BareLayout` (public and cinematic), `AdminLayout`, plus an enter transition on each route.
- **Screens:** all 21 screens from spec §17 are defined in `src/game/screens.ts` and rendered by `PlaceholderScreen`.
- **Style guide:** `/style-guide`, development builds only. Its import is removed from production builds.
- **Delivery:** route-level lazy loading is now implemented; see JavaScript delivery above.

## Landing atmosphere, ambience and jukebox

- **Landing scene:** `src/components/scene/PlatformScene.tsx` is a coded SVG night platform (skyline, canopy, tracks, headlight, stranger, trolley with the X-7 tag and the broken-seal parcel, worn station board). `RailwayClock` and the hanging station sign sit on top.
- **Ambience:** `src/audio/ambience.ts` plays `public/audio/platform-theme.{ogg,mp3}` if present, otherwise a generated drone. Volume is 0.22. See `docs/audio-brief.md`.
- **Jukebox:** `src/audio/jukeboxEngine.ts` plays `assets/music/1.mp3` to `10.mp3` in order, from track 1, looping, with equal-power crossfades (6 s automatic, 2.5 s when a track is picked). `JukeboxProvider` keeps it playing across screens. Sound on/off is the master switch; the jukebox play/pause and volume sit under it. The playlist titles and lengths are in `src/audio/playlist.ts`.
- **Jukebox UI:** freestanding cabinet on large screens (`JukeboxCabinet`), a compact dock on small screens and on game screens (`JukeboxDock`), and a selector panel (`JukeboxPanel`) with progress, transport, volume and the track list.
- **Bundle size:** the 10 tracks add about 29 MB to `dist`. They download only when played.
- **Visual checks:** `npm run screenshot -- "/" name 4000 1920 1080` captures a route with headless Edge into `testing materials/screenshots/` (gitignored).

## Login screen and persistent audio

- **Login page:** `src/pages/LoginPage.tsx` reuses the landing scene (`PlatformBackdrop`, `StationSign`) with a reservation-slip form. Key rules live in `src/game/teamKey.ts` (case and spaces ignored, letters, numbers and dashes, 64 characters at most). Submitting a well-formed key shows "login is not connected yet"; real login arrives in Task 4.
- **Shared scene pieces:** `src/components/scene/PlatformBackdrop.tsx` (scene, mist, snow, drifting ticket, scrims) and `StationSign.tsx` (clock and departure board).
- **Persistence:** `AppShell` in `src/App.tsx` mounts `AmbienceHost` (the ambience loop) and `PersistentJukebox` once, above the routes. They are never unmounted by navigation, so music, track, position, volume and play/pause carry across every screen. The jukebox shows as the cabinet on public and cinematic screens and as the compact dock on game and organizer screens.
- **Not preserved:** a full browser reload restarts the jukebox at track 1 (the sound, play/pause and volume choices are kept in `localStorage`).

## Task 2A result: art pipeline

- **Manifest:** `src/art/manifest.ts` lists 21 images with size, transparency, seamless flag, alt text, the screen that uses each, and a generation prompt. It is plain data, so Node scripts can read it.
- **Brief:** `docs/asset-brief.md` is generated from the manifest (`npm run art:brief`). A test fails if it is out of date.
- **Drop-in files:** `src/art/resolve.ts` finds `assets/art/<id>.{avif,webp,png,jpg}` and `<id>@<width>w.*` copies. `src/art/Art.tsx` renders a `<picture>` with AVIF and WebP sources, `sizes`, lazy loading and an error fallback. With no file it shows the coded placeholder at the same aspect ratio, so the layout never moves.
- **Optimizer:** `npm run art:optimize` converts raw images from `assets/art/source/` (not committed) into AVIF and WebP at 640, 1280, 1920 and 2560 wide, never larger than the source. It warns about the wrong shape, a small source, or a missing alpha channel. `npm run art:status` lists what is still a placeholder.
- **Network map:** `src/components/map/NetworkMap.tsx` draws the five origin cities and a demo GTCI convergence point on a graticule (no national border, on purpose). The real event's GTCI position remains undecided. Routes are hidden, dim or lit; lit routes draw in the origin colour with a travelling pulse, while reduced motion shows them drawn.
- **Style guide:** `/style-guide` now shows a gallery of all 21 placeholders (with real art swapped in automatically) and the map with "Restore next route".

## Task 3 result: game model, gating and rules

- **Model:** `src/game/model.ts` (team, shared journey, config and reward shapes), `steps.ts` (the ten steps in order, release keys), `schedule.ts` (the 20-minute release schedule and `releaseStatus`), `answers.ts` (answer normalization and the hash contract). Details and read costs are in `docs/data-model.md`.
- **Gating:** `src/game/gating.ts` decides which of the 21 screens a team may open (`canEnter`, `nextPathFor`) from its progress, shared Junction/Ghost/network facts, and release times, with held and opened overrides. `GateOutlet` applies it to the routes; Firestore rules independently enforce writes.
- **Answers are verified by Firestore itself.** Rules compare a salted SHA-256 of the submitted answer with hashes in `answers/{step}`, a collection teams cannot read. This replaced the plan's "hashes readable by the client". `npm run test:rules` runs 54 emulator tests; `npm run test:rules:mutation` breaks 14 rule checks one at a time and confirms the tests catch each.
- **Rules also enforce:** step order, one step per write, server timestamps, release times with organizer hold and open, shared conditions (Junction, Ghost reveal, network), the three-device limit, hint limits, and rewards that appear only after their step is solved.
- **Shared writes:** narrowly scoped `journey/shared` transitions and the create-only `finale/winner` write are enforced by rules and covered by emulator tests.
- **CI:** the workflow now installs Java and runs the rules tests before building.

## Task 4 result: Firebase, login and route guards

- **Firebase client:** `src/firebase/services.ts` builds the app. In emulator mode it always uses the demo project, so emulated data and real data can never mix. The Firebase SDK loads lazily (a separate 168 kB gzipped chunk), only for a visitor who signs in or has a saved team, so the landing page stays light.
- **Login:** `src/firebase/teamApi.ts`. A key is hashed (`teamKeyClaimId`) and looked up in `teamKeyClaims` (1 read). The device then joins with a rule-checked update with no read first (at most three devices), and the team loads in 1 read. A sign-in costs 2 reads. Signing out only forgets the team on this device and keeps its slot, so signing back in costs nothing.
- **Login warm-up:** opening `/login` starts deferred Firebase imports, anonymous authentication and one authenticated schedule read to open the Firestore connection while the player types. Concurrent preparation and submission share authentication in flight. Preparation reads no team documents and links no device; submission retries independently after a failure. The warm-up result is not cached: post-login configuration is fetched fresh. Early login now costs four reads including warm-up, rather than three. The landing page does not warm Firebase.
- **Refresh:** the saved team id plus Firebase's own anonymous session restores the team: 1 read for the team, 1 for the schedule, and 1 for the shared journey once the team has solved its origin.
- **Submitting a step:** one update with no read first. The database refuses a wrong answer or a closed step, and the app cannot tell which, so it says "not accepted". A solve is applied locally instead of reading the team back.
- **Guard:** `GateOutlet` redirects every game screen using `canEnterPath`. A visitor goes to login, a team goes back to where it belongs, and a closed stop goes to `/waiting` (a basic page now; the countdown arrives in Task 12). Dev only: `VITE_DISABLE_GATING=true` lets you browse every placeholder screen.
- **Guess limiter:** 2 s after the first wrong guess, doubling to a 30 s cap. It slows honest players only.
- **Tests:** 213 app tests (fake database), 54 rules tests and 22 emulator tests of the real Firebase code (`npm run test:firebase`).
- **Dev tools:** `npm run emulators`, `npm run seed:emulator` (demo teams and answers) and the dev stage panel (bottom right, development builds only) let you play through the flow before the puzzle screens exist.

## Test project (`the-christmas-express`)

- **Set up:** a web app is registered, the `(default)` Firestore database exists (Native mode, Standard edition), and Anonymous sign-in is enabled. The security rules from `firestore.rules` are deployed with `npx firebase deploy --only firestore:rules --project the-christmas-express`.
- **Live check:** `npm run check:live` signs in anonymously and runs 14 read-only and must-be-refused probes against the live project (key lookup allowed; answers, teams, the schedule and the shared journey cannot be read or changed by a player). It never changes data and prints a pass or fail for each.
- **Config:** the web config is in `.env.local` (not committed). Set `VITE_USE_FIREBASE_EMULATOR=false` there to run the app against this project. In emulator mode the app uses a demo project and never touches it.
- **Demo data:** `npm run seed:test-project -- --key "<service account json>"` is a dry run that lists the 19 documents (the schedule, the shared journey, the answers, three demo teams with their login keys and rewards). Add `--apply` to write them; writing resets the demo teams' progress. It uses the Admin SDK and refuses to run unless the key belongs to `the-christmas-express`, if the key file is inside the repository, or if emulator variables are set. The demo data is shared with the emulator seed (`scripts/lib/demo-data.mjs`).
- **Service account key:** a secret that gives full access to the project. Keep it outside the repository, never commit it, and use a separate key for the event project. The real organizer seed script (Task 6) reads the event's teams and answers from private files in the same way.
- **Verified in the cloud:** a browser run against this project (login, a wrong answer refused, right answers, a refresh, typed-ahead addresses turned back) matched the emulator run, and the saved team showed server-stamped step times.

## Task 5 result: read-budget instrumentation

- **Counter:** `src/firebase/readCounter.ts` counts direct reads, the reads the security rules make on the app's behalf, live-listener deliveries and writes. In development `window.readCounts.snapshot()`, `.session()` and `.reset()` expose it. It keeps a running total per tab across refreshes.
- **One door to the database:** `src/firebase/counted.ts` holds the only reads and writes (`countedGetDoc`, `countedGetDocs`, `countedUpdateDoc`, `countedOnSnapshot`). `npm run check:reads` fails if any other file touches Firestore directly.
- **Budgets and estimate:** `src/game/readBudget.ts` has the cost of each action, `ruleReadsForStep` (mirrored against `firestore.rules` by a test), the whole-event estimate (about 8,500 reads for 15 teams, against a 15,000 target and a 50,000 limit), the two quota windows, and the reset time (13:30 IST in December).
- **Panel:** `ReadBudgetPanel` shows this page, this tab and the event estimate. It is in the dev panel and on the style guide, and the organizer dashboard (Task 6) will reuse it.
- **Budget tests:** `emulator-tests/budget.test.ts` (22 tests against the real code and the emulator). Four deliberate mistakes were each caught.
- **Two savings found while measuring:** finishing Puzzle 1 now loads only the shared journey (1 read instead of 2), and the page-load restore runs once even when React runs effects twice in development (a refresh was reading the team twice).
- **Measured in a real browser against the cloud test project:** sign in 3 reads, a wrong answer or a solve 1 write plus its rule reads, a refresh 2 reads (3 after Puzzle 1). A tab that signed in, solved four steps and refreshed twice used 17 reads.

## Task 13 follow-up: Puzzle 3 manifest mechanic

- **Demo puzzle:** eight shuffled movement slips must be connected by matching each arrival station and time to the next departure, starting at The Junction at 21:15. The ordered stamps extract `DIVERTED`; the route loops through the same fictional stops and returns to The Junction.
- **Implementation:** route fragments and connection validation live in `src/game/routeManifest.ts`; `RouteManifestPage` exposes the extraction only after all slips are correctly connected.
- **Coverage:** `tests/routeManifest.test.ts` checks the unique chain, extraction, invalid links, and the page's full solve path.
- **Scope:** this is demo content. The real-event manifest remains an open content decision in `ANSWER-KEY.md`.
