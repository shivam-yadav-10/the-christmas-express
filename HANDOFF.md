# Session handoff — 2026-11-26

Read this before resuming work. It describes exactly what's done, what's a known quirk (not a bug),
and what's still open. Delete or replace this file once its contents are stale.

## State

**Ghost Station instruments implemented LIVE (2026-12-03):** `/ghost-station` now
uses the approved four-stage coin/ferry/queens/meridian puzzle instead of microfilm.
`src/components/GhostStationInstruments.tsx`, `src/game/ghostStation.ts`,
`src/game/ghostStationSession.ts`, and `src/pages/ghost-station-instruments.css`
are shared with the retained standalone preview. Live hides review selectors and
blocks scene bypasses. The server-assigned team number selects one of four
variants; current teams 1–4 recover LANTERN/WHISTLE/SIGNALS/SIDINGS. The final
read-only AnswerForm is mounted only after the lock opens, submits to existing
Firestore answer validation, and preserves the existing shared reveal.
Live checkpoints use `christmas-express.ghost-station.v1:<teamId>` and reject
incomplete dependency chains; preview data remains separate. Completed
instruments save before Continue. Shared reduced-motion settings disable
instrument animations/waits as well as the arrival film.
User approved a targeted cloud update: the four `answers/ghost-station` team
variants have been updated and verified; no team progress, shared reveal,
assignment, tickets, keys, devices or other answer documents were written.
New seeds and emulator dry-run use the same team-word mapping. Repeatable targeted
migration: `node scripts/update-ghost-station-answers.mjs --key "<external service account>"`
(dry run), add `--apply` to update. Do not reseed/reset the cloud to change answers.

**Original Ghost Station four-instrument design study (now shared with live):** open
`/testing%20materials/ghost-station-preview.html`. An interactive standalone
mockup uses the current station video behind a brass parcel scale, ferry diorama,
archive queen board and seven-ring meridian lock. User-approved rules: exactly
two weighings before committing one of nine heavy-coin candidates; a wrong coin
shows the ghost and resets only that stage with a different heavy coin. The
coin releases a numbered ferry permit. The classic ferry carries the boatman
and ONE cargo token, not seven stones; weights 4/3/2 are markings only.
Final delivery order excludes landings subsequently undone by a return.
Permit, team and delivery order select three nonattacking queen anchors with
exactly one seven-queen completion. Column emblems feed the seven-ring lock;
rings 2/4/6 also turn 1/3/5 in the same direction. Alignment opens a separate
seven-letter message. Provisional preview words for A/B/C/D are LANTERN,
WHISTLE, SIGNALS, SIDINGS, not live answer configuration. Team and scene review
selectors are explicitly preview-only; normal stage navigation unlocks in order.
No live routes, trailer, answers, Firebase data or shared reveal logic changed.
Approved and promoted to live as recorded above; the preview remains isolated.

**Ghost Station mockup polish:** scale tilt is a current instrument reading,
separate from its immutable two-reading history; clearing or changing pan contents
levels it without refunding weighings. Coin tokens appear on the pans and a brass
gauge follows measured tilt. Instrument changes use a covered 240ms/520ms
fade with animated panel height, focus handoff and scroll positioning. The ferry
now carries its token for a 1050ms crossing, preventing input until arrival;
water, wake, boat, coins, witness lights, evidence drawers and queen placements
are animated. Cryptex rings visibly rotate continuously through wraparound,
including coupled rings; the solved court traces its route in light.
Reduced motion removes animation/waits. Completed stages (saved immediately on
solve, before Continue), their evidence, selected team, open word and current scene
survive reload in `sessionStorage` key `christmas-express.ghost-study.v1`,
independently for each preview team. Unfinished attempts restart on reload.
Reset saved mockup explicitly clears the preview session; corrupt/unavailable
storage displays a warning rather than silently claiming a successful save.
These mockup refinements are now shared with live Ghost Station as recorded above.

**Ghost Station arrival film wired:** four supplied `ghost-station-01` through
`ghost-station-04` clips play in order on `/ghost-station` before its existing puzzle.
Only captions are visible; Skip/Retry controls reveal on keyboard focus or error,
and Escape skips. Captions match the previous VideoTrailer's 15dvh bottom spacing
and responsive sizing. Hold outgoing frames until the next clip plays, then dissolve
over 700ms; pause in hidden tabs and clean up players on departure. A 900ms curtain
closes before mounting the puzzle and waits for background readiness before opening.
`ghost-station-background.mp4` loops with the shared two-player dissolve; reduced
motion skips cinema and uses the existing station still. Already-solved teams go
straight to their existing reveal/waiting screen. No answers, progress or reveal
rules changed. Arrival clips are muted and temporarily yield jukebox/ambience;
no separate Ghost Station soundtrack has been supplied or added.

**Jukebox expanded to 20 songs:** titles and durations match `assets/music/1.mp3`
through `20.mp3`. Track and playback position are saved per tab every second,
on page hide/visibility changes, and before disposal. Both normal and hard refresh
restore playback; browsers cannot reliably distinguish them. The selector's
Restart playlist button explicitly returns to track 1 at 0:00 and starts playback.
Master sound, pause and volume preferences remain unchanged. Autoplay may require
a gesture after refresh; persistence failures are logged and shown in the selector.

**Origin travel now uses the five supplied MP4s:** `leaving-the-origin`,
`beyond-the-glass`, `other-trains`, `the-passenger-copy`, `the-junction`.
Sequence on media completion, preload the next clip, hold outgoing frames until
the next player starts, and dissolve over 700ms. Keep the screen clean: captions
and team stamp only; transport reveals on keyboard focus or error. Final reminder,
skip, team letter and 900ms exit fade are preserved. The dedicated
`origin-travel-trailer-music.mp3` soundtrack temporarily suspends the jukebox,
respects master sound, fades to 25% over three seconds, ducks to 12.5% and loops
on the reminder, then fades out on departure. Reduced motion
mounts no videos and shows the static arrival reminder. Playback failures show
Retry/Skip, and hidden tabs pause the current player.

**Hyderabad origin revamped:** `HyderabadPuzzle` now presents a dedicated responsive
signal-box console: join connected anchors through four junction columns and choose
among 16 platform destinations. No freehand drawing, switch toggles or visible hints.
Curved rails use recessed beds, brass selection halos and illuminated junctions.
Check runs an inspection light for 450ms per rail (2.25s total), stopping at the first hidden
break. Failure reuses the archive's shared `PuzzleGhost` apparition and shuffles destination numbers;
discovered broken rails remain marked during the visit. The single intact route
always reaches platform 4. Its lamp illuminates only on successful inspection;
after 2.4 seconds the map is replaced by the centered instruction/answer panel.
Final answer/progression remain unchanged. Desktop uses a horizontal rail map and
adjacent 4-by-4 platform grid; phones stack a vertical map and touch-friendly grid.
Undo, erase and native keyboard-operable anchors share the same route validation.
Reduced motion bypasses animation/ghost/hold. Model: `src/game/hyderabadInterlock.ts`.

**Five-clip video trailer (implemented live):** Prologue and `/trailer` replay now
use shared `VideoTrailer` through `BoardingTrailer`. Open
`/testing%20materials/trailer-video-preview.html` for the same screening with no navigation.
It plays the five supplied
`trailer-01` through `trailer-05` MP4s in order, at their actual durations.
The next clip preloads and the outgoing last frame stays visible until the next
player starts. Existing narration is overlaid, with a captions toggle, pause/play,
skip and replayable title. An explicit Enable audio & start trailer gate hides all
clips until `assets/music/trailer-music.mp3` successfully starts from the user gesture.
During playback only narration captions are visible; transport controls reveal on keyboard
focus or pause/error. The opening and closing cards use a midnight railway atmosphere,
mist, brass reservation seal and framed typography, with no videos before consent.
The continuous soundtrack fades from zero to 25% over three seconds, follows pause/resume,
then fades to 12.5% over three seconds on the title and loops until departure. Exit fades
to silence over 900ms before calling the existing navigation; unmount cleans up playback.
Replay rewinds the track and repeats the fade-in. Failed audio enable keeps the gate
visible with retry feedback. A subtle border vignette adds cinematic framing.
The live wrapper preserves modal focus, Escape/skip, shared audio settings and jukebox
suspension, without progress writes. Clips 6/7 are excluded.
Reduced motion waits for explicit playback. Playback/load errors are visible.

**Prologue validation:** The entire cipher strip must read CHRISTMAS before answer
entry, copying or submission unlocks. Changing any decoded letter relocks the slip,
including previously entered answers. The submit handler also checks the local gate;
the existing server answer validation remains authoritative.

**Six new background videos (implemented live):** All five live origin pages and the
live Junction console now share `ArtVideoBackground` with their retained mockups, pairing
existing artwork with the matching MP4 in `assets/art/source`. Playback uses the two-player
crossfade engine, muted and automatic with no local controls. Shared reduced-motion settings
use still artwork without loading video. Failed playback shows an explicit message and
restores the corresponding artwork. The earlier live boarding video remains in place.

**2 December fresh test run:** Reset and verified every team in the cloud test project
`the-christmas-express` (four teams), including solved steps, times, attempts, hints,
last-seen and answer-check state; reset the shared journey and cleared the winner.
Team identities, keys, device memberships, tickets/check-in codes, reward definitions,
answers, Ghost assignment and schedule were preserved. Existing browser tabs must refresh
to load the fresh cloud state. Bombay checkpoints now use `bombay-switchboard.v2` and
archive checkpoints `luggage-archive.v3`, ignoring previous-run local unlocks.
Reusable allow-listed reset: `node scripts/reset-test-progress.mjs --key "<external service account>"`
for a read-only preview; add `--apply` to reset. It refuses emulator targets, other
projects and more than 400 teams, commits atomically and verifies the resulting documents.

**Luggage haunted archive (implemented live):** `/train/luggage` and the retained
`/testing%20materials/luggage-archive-preview.html` share `LuggageArchive`,
`LuggageArchivePuzzles`, the archive model/audio and scoped stylesheet:
a fading train-jolt opening, glitching full-screen control takeover, then four
large interactive archive scenes. Recover dated spectral markings, reconstruct
rotated paper scraps, decode and reverse a Morse heading, and reproduce a 16-note
piano recording to animate the vault open. Each stage restores a sealed statement
in the background; only all four together reveal the three-column luggage dossier.
Live sound/motion controls use shared preferences. Only the standalone preview
has scene-review bypasses and local report checking; it never changes team progress.
The live experience saves each completed instrument immediately in per-team tab storage
(`christmas-express.luggage-archive.v3:<teamId>`, integer 0–4); reload resumes at the
next instrument or the dossier. Incompatible old `luggage-record.v1` optical/cryptex
stages are not migrated. Already server-solved teams retain the completed-stop screen.
Storage failures warn visibly and keep the current page playable. These are local UX
gates, not server authorization. The final manifest, paid hints, manual BEACON extraction
and existing `missing-coach` server submission/Ghost Station navigation are unchanged.
Scene changes retain the outgoing screen for a 320ms fade, then fade in the next
screen over 600ms; controls lock during the handoff and still mode skips it.
The signal reference pairs each letter with a readable, non-wrapping Morse code.
Wrong submissions in all four scenes repeat a short apparition while resetting
only the active board. Previously recovered records and an opened dispatch seal
remain unlocked. Still mode suppresses the apparition; reset feedback remains.
Spectral inspection now requires Violet (symbol), then Amber (larger year),
then Cold (VOID/VALID) on each plate; later lenses cannot skip earlier layers.
All 24 documents must be fully inspected before authentication; exactly seven
report VALID, including three false positives (1886/split-key, 1900/crown,
1915/dotted-moon).
Teams select four actual documents rather than entering the first four symbol
buttons. Only 1891/wave, 1897/key, 1903/moon and 1912/eye authenticate; their
date-ordered marks preserve the existing dispatch bridge.
Documents are small 9:16 portrait cards, scattered with varied angles and offsets
across the desk, with safe responsive spacing and accessible touch targets.
Wrong combinations clear selections and reshuffle safe scattered positions but retain
analysis, allowing all 35 four-document combinations without repeating 72 inspections.
The dispatch seal offers 12 interleaved symbols, including six subtly different
lookalikes. The first four buttons are not the answer; the original wave, key,
moon, eye bridge remains the only accepted sequence.
All four archive workbenches share a dark translucent backing, inset spacing and
soft outer shadow so instructions and controls remain readable over the luggage video.
The live archive uses only the shared puzzle header; its extra archive-label row and
local sound/motion buttons are removed. Preview-only controls remain in the design study.
Vault transmission and piano are explicitly activated audio independent of global sound.
Only transmission playback takes audio focus: jukebox output mutes immediately and
ambience yields, then both resume according to unchanged preferences on finish/error/unmount.
The private ANSWER-KEY.md includes the complete four-stage walkthrough, note/key
sequences, parcel assignments and current source-defined answers for all four demo teams.
The recovered manifest uses compact tags without visible parcel IDs or colour text,
with circular letter stamps on the right. Reset tags clears assignments; clicking a
filled handler with no tag selected returns that tag. A fully filled wrong arrangement
triggers the existing ghost/reset timing and clears all tags, preserving archive recovery.
The supplied `luggage-background.mp4` loops throughout the luggage experience
with cross-dissolves, a readable shade and a coach-x7 still for reduced motion/errors.
Ledger copy no longer discloses the lens sequence, discard/sorting rule or layer
counts. The desk note is atmospheric only; unrevealed dates show scratches rather
than "DATE OBSCURED". Teams must infer the inspection and seal logic themselves.
The acoustic vault now has an ivory/ebony one-octave piano (eight white and five
black playable keys) with printed computer-key shortcuts. Per the latest request,
melody playback highlights its keys, replacing the earlier ear-only presentation.
Audio uses softer harmonic piano synthesis with overlapping, longer string decays.
The live vault temporarily mutes/pauses the jukebox and yields ambience during
transmission, restoring them on finish/error/unmount without changing preferences.
Transmission and piano ignore global sound settings. Playback highlights follow
the audio schedule and clear on completion/unmount;
replay never fills answer slots. Wrong phrases retain the ghost/reset behavior.
Piano shortcuts now listen throughout the active vault scene, including after
sound/replay actions, rather than requiring piano focus. Typing fields, modifier
shortcuts, held-key repeats and scene transitions are excluded. The 16-note melody
includes all five black keys (W/E/T/Y/U); counters and validation use its length.
Correct dispatch-seal entry now cracks the wax into two falling halves, releases
the binding and rotates the folder cover open. The fragments unfold underneath
over 1.8 seconds and remain disabled until opening finishes. Still mode opens
immediately; departure clears the timer. The live route uses the full-width canvas
without a route-transform wrapper. Witness statements appear only in the final dossier.

**Missing Coach luggage board:** `/train/luggage` now presents the control record,
four draggable luggage tags, crew register and passenger instructions in responsive
case-file panels. Players can also select a tag and then a handler using touch or
keyboard; moving a tag replaces the previous occupant. The original clues, unique
assignments and paid hints remain. A matched manifest reveals the broken-seal receipt,
but players must extract and type the transmitter word themselves. Moving a tag
relocks the report. The board is a local UX gate; the existing server-validated
answer and Ghost Station progression remain unchanged.

**Bombay switchboard:** `/train/bombay` first shows the approved eight-switch archive
control board. Indicator feedback is the only rule clue; confirming an incorrect
configuration triggers a ghost, resets the switches and shuffles their positions.
Correct confirmation opens the existing evidence and paid hints without a new server
submission. A versioned, team-specific session-storage flag retains the unlock in the
same tab; unavailable storage displays a warning and permits the current page to
continue. This is a client-side UX gate, not server-enforced authorization. Solved-team
revisits retain the existing completed screen. The interactive standalone
`/testing%20materials/bombay-switchboard-preview.html` shares the component without saving progress.
Reduced-motion settings suppress the apparition animation and switch transitions.
The switchboard and evidence share a decorative window-droplet layer and frequent
1–3-second storm cues, with thunder respecting sound settings. Reduced motion keeps
droplets static and disables lightning; the effect is behind the puzzle panels.

**Junction boarding authorization (implemented live):** After shared clearance and the
existing signal sequence reaches green, `/junction` closes a 900ms dark curtain before
switching to the platform video. Once video playback or its still fallback is ready,
the curtain opens and a 6.5-second centered trailer beat fades in "The line is clear.",
then "The signals have changed. The Express is waiting.", before fading out.
The narrower announcement board then appears on the left with "Attention Passengers",
the green departure signal on the right, and Board the Express directly below the
announcement board, centered within its left column. The ticket-retention sentence is removed.
Reduced motion and the design preview show the boarding layout immediately.
`JunctionBoarding` is shared with the retained
`/testing%20materials/junction-boarding-preview.html`, where boarding is disabled and no progress is changed.
Both mockup and live boarding use `assets/art/source/platform-night.mp4`. Shared
`PlatformVideo` overlaps two muted players with a 1.2-second dissolve at each loop,
avoiding the end-to-start cut. Background playback is automatic with no local play/pause
controls. Reduced motion stops playback; visible playback errors and still-art fallback
remain available. The live page respects shared motion settings. Future video backgrounds
will be supplied from existing artwork; other screens have not yet been converted.
The live route, completion gating and reduced-motion signal behavior remain unchanged.

**Manifest cinematic entrance:** Board the Express closes a 900ms dark curtain before
navigation. `/train/manifest` bypasses the route slide and fades in its backdrop.
Its heading appears at viewport center, followed by the subtitle; after 6.5 seconds
the group docks at the top over 1.8 seconds. Puzzle panels reveal at nine seconds.
Hidden panels remain inert and do not receive rain collisions or splash borders until
revealed. Background rainfall continues throughout. Reduced motion bypasses staging.
An accepted manifest report closes the same 900ms viewport curtain before navigating
to the latest guarded destination. Bombay opens through its matching 900ms reveal,
without the generic route slide, for both switchboard and evidence revisits.
Reduced motion bypasses these fades; incorrect answers remain on the manifest.
Solving Bombay's local switchboard also closes the curtain over 900ms before
replacing it with the evidence puzzle, then fades that view in over 900ms.
Weather and the session checkpoint persist; reduced motion swaps immediately.

**Junction console (implemented live):** `/junction` now uses the approved console after
the intro. Shared `src/components/JunctionConsole.tsx` and scoped `junction-console.css`
power both the live page and retained `/testing%20materials/junction-design-preview.html` mockup. Generated Junction
artwork, a brass platform dial/range, hour/minute wheels, approach compass, signal-position
buttons with moving lever, coach wheels, and letter slots in the existing origin order.
Departure and coach wheels rotate by vertical mouse/touch drag with pointer capture,
wrap around, and retain +/- buttons and Arrow/Home/End keyboard controls. Neighboring
values follow fractional drag positions continuously with cylindrical tilt; release and
button/keyboard changes settle smoothly onto a value (disabled under reduced motion).
Passenger instructions reuse the shared static warm Christmas-light border.
Live submission serializes the instruments and ordered letters through the existing
`junctionAnswer`/`completeJunction` path. Controls lock while pending; incomplete selections
and invalid stamp input report a visible message. Existing shared clearance refresh, error
feedback, signal sequence and Board the Express navigation remain. Instrument changes are
local, without database calls. Sidebar uses the team's real origin/letter and retains the Jaipur
backup. Artwork fills the viewport behind transparent navigation; intro remains edge-to-edge.
Preview Review departure order only echoes local settings and never checks or saves answers.
Its sidebar remains explicitly a Hyderabad specimen. Reduced motion disables wheel/lever transitions.

**Junction introduction:** `/junction` now opens with a minimal 24-second cinematic:
The intro fills the viewport behind transparent navigation, without the console's width
constraint or padding; opening the console restores its normal layout.
looping `platform-night.mp4` with crossfaded loops and three narrative captions, without
the signal-box graphic or Arrival notes. Three eight-second shots; no progress
bar or new audio. Skip intro and Escape reveal the final Continue action without submitting
anything. Reduced motion shows the static platform artwork and final scene immediately;
video failures show the same still with a status message.
The shared `JunctionIntro` also powers `/junction/arrivals`, whose Continue
passes navigation state to avoid replaying the intro before the console. Shared Junction
completion still bypasses the intro and existing puzzle mechanics remain unchanged.
Travel exits through a viewport-wide 900ms dark curtain covering navigation as well as
the film. The Junction holds that same opaque frame until its video starts (or its
explicit still fallback appears), then fades in over 900ms. Caption timing starts on
readiness; reduced motion bypasses the curtain.
Go to the Junction console uses the same 900ms closing fade, holds the dark frame
until the puzzle background plays or falls back to its still, then reveals over 900ms.
Repeated clicks are disabled; this also applies to `/junction/arrivals`.
After the console background is ready, its introduction fades in over 1.8 seconds
following the 900ms curtain reveal. The puzzle and passenger dispatches stay hidden
and unfocusable for five seconds, then fade in together over 1.6 seconds.
Reduced motion and previews show the console immediately.
Files: `src/components/JunctionIntro.tsx`, `src/pages/junction-intro.css`,
`tests/junctionIntro.test.tsx`.

**Origin departure film:** `/origin/travel` now plays five eight-second illustrated shots:
the team's origin recedes, a rain-streaked carriage window passes night scenery, distant
train lights converge, the team's departure-letter ticket stamp is shown, and the Junction
emerges through drifting fog. Existing responsive Art assets/fallbacks are reused. Skip
journey or Escape reveals the arrival screen rather than navigating immediately; that
screen repeats the stamp and keeps the existing Arrive at the Junction progression.
Reduced motion shows the static arrival and stamp immediately. Hidden tabs do not advance
shots. Journey notes provide the full text without watching; no new audio or database reads
are introduced. Main files: `OriginTravelPage.tsx`, `departure.css`, `originTravel.test.tsx`.

**27 November origin presentation:** All five live `/origin` variants now use generated station
artwork, cream headlines, tactile code-rendered clues and a compact midnight/teal answer panel.
Hyderabad has a brass departure board, Mumbai a local timetable and paper ticket clue,
Jaipur a five-signal lever cabin, Kolkata a flashlight letter search, and Goa a postcard with
taped wave-height stickers. Mumbai's missing time is set with four rotating digit wheels
before typing is unlocked. Goa stickers must be dragged (mouse/touch) or reordered with
Left/Right keys into rising wave-height order before typing. Jaipur requires all five
levers to match the visible diagram: red down, yellow halfway, green up. Kolkata uses a
cursor-following flashlight over seven scattered letters in randomized, non-overlapping
regions, including three decoys (R, M, L). Letters remain visible once found; finding all seven unlocks compass selection
instead of typing. Touch drag/tap and keyboard focus also discover letters. The same
component powers its mockup. Moving other interactions out of their correct configuration
relocks entry; Kolkata's discoveries and compass choice persist until reload. These are local UX gates,
not new server authorization rules. Hints remain accessible and now describe the interactions.
Player-facing copy, hints and progress messages do not disclose the total letter count,
the number of decoys, or the answer's letter count.
The underlying answers, hint penalties, rewards and travel/Junction progression
are unchanged; completed revisits still use the shared completion page. Responsive artwork
uses the existing Art resolver/placeholder, is decorative, and contains no authoritative clues.
Origin pages now open with a centered headline fade, followed by the subtitle, a reading
pause, a glide into the puzzle layout, then a slow clue/answer fade.
The opening now has a 0.9-second atmospheric pause, 2.7-second headline/subtitle fades
separated by a pause, a 4.5-second reading hold, a 3.15-second glide, and a 4.5-second
sine-eased puzzle reveal after a settling pause. The postcard starts explicitly transparent.
The docking glide now lasts 3.15 seconds and animates each word's alignment offset so
centered text transitions to left alignment without snapping. A soft dark mist sits behind
the introduction in both positions for contrast.
Puzzle controls are inert during the introduction; scrolling and observers are restored on reveal or departure.
Reduced motion skips straight to the final layout. New scene/object animations are deferred.
Keep the standalone mockups in `testing materials/`:
Passenger instruction panels have static warm Christmas border lights, shared with all
five mockups; decorative layers ignore pointer input and fade with the panel entrance.
`origin-previews.html` links all five; `origin-design-preview.html` is Hyderabad, with
`origin-{mumbai,jaipur,kolkata,goa}-design-preview.html` for the others.
The four interactive mockups mount the same live `OriginInteractions` components through
`origin-preview-interactions.tsx`. Local prerequisites unlock their preview answer fields,
but Confirm departure and hints stay disconnected; no game provider or Firebase calls are used.

**27 November passenger hub:** `/home` is a cinematic midnight-station dashboard with an original
Three.js handcrafted miniature: midnight-blue/black locomotive, weathered fittings, warm windows and
a textured station platform. The lazy-loaded scene has restrained pointer parallax, no touch
gesture capture, and a static view under reduced motion. GPU resources are released on departure;
rendering pauses offscreen and in hidden tabs. A visible retry notice handles graphics failure.
The rejected photograph and its assets have been removed. The home now has heavy 3D rain:
independently seeded drop positions, lengths, slopes and speeds fill a deep volume.
Paths are raycast once against the miniature; trackside paths and contacts follow their moving tiles.
Drops stop at first contact and small
normal-oriented sprays appear on roofs, the boiler and platform. Depth testing hides rear drops.
The train now travels in a camera-relative tracking view: wheels turn, connecting rods cycle,
and three evenly spaced station/track tiles pass behind it in a seamless loop at 0.42 world units
per active second. Lamps, halos and pool targets travel together; shadows update during travel.
Reduced motion restores the original stationary composition. Geometry and paint are unchanged.
Reduced motion freezes rain and suppresses splashes. There are also
slow isolated lightning pulses (29 seconds apart), softly flickering platform lamps, and occasional
window silhouettes. The first strike starts after four active scene seconds; the visible bolt
and cool scene illumination pulse together. Ambient fill is very low; platform and ground use
near-black, rough materials to avoid broad blue reflections. Lamp pools are narrow and restrained;
bright emissive lantern cores, broad halos and downward spot pools provide local warm contrast.
Reduced motion freezes rain and steam, steadies lamps and hides lightning
and figures. These are decorative, not clues; no new audio is introduced.
Moving mist, a spoiler-safe route, current
objective, physical-ticket details, hint balance and an on-demand origin-reward locker. New
teams still start with the trailer and Prologue; solving the Prologue now dissolves into home,
whose Continue journey link leads to the ticket hunt. Returning logins and the signed-in public
landing CTA lead home. Puzzle chrome and cinematic pages offer a home link. Public landing/login
visuals are unchanged. Shared barriers and scheduled releases still govern Continue journey;
future stops have neither names nor links, including while waiting for the network quorum.
The hub adds no automatic database reads or listeners. Opening earned origin clues costs one
reward read plus one rule read; manual Refresh journey uses the existing refresh budget.
No Firebase reset or rules changes are required for this feature.
The home header is transparent, without a tint, blur, border or shadow. Header controls
match Continue journey's cream-gold gradient, dark text, rounded corners and hover lift,
with visible focus/pressed states and at least 2.75rem header touch targets.
The scene extends upward behind the header; the orthographic camera adds sky at the top
without changing the train's scale or lower-hero placement. Mobile retains its lower scene crop.
The header wordmark uses bold cream Nunito lettering, a double-ring 1225 seal and a
brighter monospaced service line; restrained text glow preserves readability over the scene.
Puzzle routes no longer display the shared top bar, progress tracker or settings. A discreet
cream-gold Journey home text link at the top of each puzzle returns to hub controls; the envelope hunt follows the
same navigation pattern. Cinematic and organizer layouts keep their existing controls.
Puzzle headers share the home page's ExpressBrand wordmark and 1225 seal, on a transparent
background with no progress tracker or settings toolbar.
Journey home has no underline; its larger arrow scales on hover or keyboard focus.
The text-only Deboard Train action signs out this device in one click, without confirmation.
The home journey tracker is now a compact Unfold your journey widget. It opens a centered,
size-bounded native modal railway chart with contour terrain, a river, woodland, compass, paper folds and a winding
twelve-stop route. Cleared/current stations link through existing gating; future names and
links remain absent. Opening/closing adds no reads; Refresh journey remains explicit.
Native modal focus containment/Escape, scroll restoration and reduced-motion fade are supported.
Paper panels unfold on opening and fold before dismissal or station navigation. Undiscovered
markers are obscured by drifting mist; reduced motion freezes the mist and uses short fades.
Revisiting solved puzzles now shows a shared Stamped & cleared completion page instead of
fresh answer inputs. Completion is captured on route entry so successful live solves retain
their existing reveal/navigation. The ticket remains readable; Ghost/network recovery and
waiting screens remain active until their shared milestones finish. No extra reads or writes.
The ticket reveal now uses a responsive midnight/gold reservation dossier: narrative and
cream-gold Continue action alongside the original ticket, with a prominent origin-letter seal.
Ticket data, hidden destination, clue wording and progression remain unchanged.

**Ticket-hunt update:** A full-screen physical ticket hunt follows the passenger hub. Each
team decodes its assigned office location, finds its labeled envelope, and enters a separate
team-specific check-in code. The location check is local; Firestore checks the code and stores
the successful normalized value in that team's `answerCheck`. The demo assignments use reception
(two teams), printers and pantry; cafeteria and water dispenser clues are also supported.

Each seed generates new unique codes. For the local emulator run
`npm run seed:emulator -- --manifest "<private path outside the project>"`; for the approved cloud
test project use `npm run seed:test-project -- --key "<service account file>" --manifest "<private path outside the project>" --apply`.
The manifest is created before writes and never overwritten. Keep it private; print each block
as a ticket and place it in an envelope labeled with the team name at its assigned location.
If a ticket is inaccessible, an organizer can retrieve its code from the manifest. Each reseed
invalidates earlier tickets. The cloud reset touches only the four demo teams and their claims,
the shared journey, the envelope answers and the previous winner; it preserves the schedule,
other answers, Ghost assignment and legacy team documents. The ticket-hunt rules were deployed
and the approved reset applied to `the-christmas-express` on 26 November. The four teams, shared
reset, cleared winner and manifest hashes were verified. A temporary isolated cloud team confirmed
that missing and wrong codes are refused and the correct code succeeds; it and its answer variant
were removed. Protect the manifest directory with appropriate OS permissions; file mode flags
alone do not guarantee privacy on Windows.

**26 November design discussion:** The approved story, trailer, Ghost-team, competition and
finale decisions are recorded in the update at the top of
`the-christmas-express-development-spec.md`. That update supersedes conflicting older text.
The platform-only trailer now crossfades between five separately illustrated shots: an empty
station, an approaching train, carriage windows, a personalized reservation and opening doors.
Timed silhouettes, drifting mist and dust, a content warning and optional Prologue recap support
the story without making trailer imagery a puzzle clue. Reduced motion
suppresses the scare and figure animations. Ghost reveal copy no longer names or identifies the
team on screen before redemption; redemption hints use the normal persisted hint counter. The
finale no longer claims or displays a winner, and the Ghost team's own ticket acknowledges its
route-restorer role. The existing final solve already stores a server timestamp and hint counts.

**Not yet implemented:** These presentation changes do not make the Ghost identity private:
signed-in users can still read `organizer/assignment` and the revealed identity in shared data.
The shared reveal still triggers on the first solve, network contributions still wait for
reversal, and the existing arrival/results flow has no all-team finale barrier. The mandatory
Ghost instructions, finished worker story and substantial railway-command Prologue also remain
to be designed and wired. Do not present the demo as meeting those event requirements.
Existing `finale/winner` records are not deleted or changed; the UI no longer writes new ones.

All 21 spec screens (Tasks 1–21), plus the passenger hub, are built and routed in `src/App.tsx`. Demo mechanics for the
remaining puzzles are covered by focused page tests, Firestore rules tests, and emulator-backed
TeamApi tests; the real-event puzzle content remains a separate decision.

Most recent checks before the current demo-team replacement: `npm run check` (328 tests),
`npm run build`, and `npm run test:firebase` (67 rules tests and 52 client-emulator tests).

The cloud test project `the-christmas-express` was reseeded with the four named demo teams for a
fresh start, including clearing the previous winner and legacy demo records. The previous
Firestore rules were deployed there and the four team claims were verified through an anonymous
client. The demo team keys and answers are in `ANSWER-KEY.md` §4.

The intro through the Junction was refreshed for stronger mystery and collaboration. The prologue
uses a responsive three-column layout with a per-letter cipher wheel and a decoded strip that can
be transferred to the answer slip. Its station background has moving mist, light and dust, with
reduced-motion support. Drag or tap the dial, scroll over it, or use arrow keys to turn a letter;
the previous/next arrows select another letter. Each origin has a ticket stamp to share, Goa's postcard has extractable
fragments, and the Junction provides a Jaipur backup clue for the four-team demo. Answers and
Firestore progress remain compatible; the frontend changes do not reset cloud progress.

The post-login Boarding Call begins with a skippable five-scene, 70-second horror-mystery trailer.
The trailer stays outside on the platform and leads to the boarding-clearance title. It starts
automatically and follows the shared sound setting (off by default);
existing jukebox and ambience playback pause during it and resume according to the player's settings
afterward. The platform dissolves into the trailer, and the trailer fades into the Prologue puzzle
(immediately with reduced motion). Teams that have solved
the Prologue can use **Replay trailer** in the game chrome; replay returns them to their previous
screen without changing progress. The landing and login pages are unchanged by this trailer.

## Architecture added this session (Tasks 11–21)

- `src/game/routeManifest.ts` and `RouteManifestPage.tsx`: Puzzle 3 now has a playable eight-slip route reconstruction. Matching consecutive station/time records orders the stamps to extract `DIVERTED`; the demo solution and real-event content caveat are recorded in `ANSWER-KEY.md`.
- `tests/routeManifest.test.tsx`: verifies the unique route, extraction, invalid links, and end-to-end page solve.
- `firestore.rules`: `journey/shared` gained 5 team-writable transitions
  (`verifyingOwnOrigin` was pre-existing; added `completingJunction`, `revealingGhost`,
  `reversingOverride`, `completingNetwork`), plus `finale/winner` became team-creatable
  (create-only; organizer keeps update/delete). Each transition follows the same shape: the
  acting team's id travels in the write itself, the rule does a `get()` lookup to verify
  membership/state, and the write touches only its transition fields. Network appends a distinct
  contributor id; completion is derived from the contributor count.

- **Important gotcha found**: a Firestore rule can validate a client's write but cannot fabricate
  a value the client doesn't have. `revealingGhost()` needs to write the real `ghost.teamId`, but
  there are no Cloud Functions in this project, so `organizer/assignment` (only that one document,
  not the rest of `organizer/*`) had to be made readable by any signed-in team so the client can
  read `ghostTeamId` before writing it. Documented in `docs/data-model.md` under "Why the Ghost
  assignment is readable". If re-architecting, consider Cloud Functions instead, to keep
  `organizer/assignment` fully private.

- `src/firebase/teamApi.ts`: `completeJunction`, `revealGhost`, `reverseOverride`,
  `completeNetwork`, `claimVictory` are all implemented. `revealGhost` reads
  `organizer/assignment` first, then writes `ghost.teamId` explicitly — this was a real bug
  (originally omitted; the reveal could never satisfy its own rule) caught only by the
  end-to-end dry run, not by unit or rules tests in isolation.

- `src/game/answers.ts`: `junctionAnswer()` combiner (6 fields joined with `|`, each
  `compactAnswer`'d separately), same shape as `lastTicketAnswer`.

- `src/firebase/counted.ts`: `countedCreateDoc()` added for `finale/winner`'s create-only
  semantics.

- `scripts/lib/demo-data.mjs`: seeds four named replacement demo teams, derives each proof from its
  ticket/origin, and removes the previous demo team docs, seeded rewards, and hashed key claims
  when reseeding. The Ghost assignment is
  (`GHOST_TEAM_ID = 'demo-team-kabir-mehta-9q2m'`, the Mumbai team, matching the spec's own
  retrospective clue about "Mumbai log"), `answers/junction`, and a `ghost` variant on
  `answers/network` for the redemption puzzle (separate from the `all` variant other teams use
  for the normal network puzzle — both are currently `restored` as demo values, kept as distinct
  variants so real-event content can differ).

- New pages (all under `src/pages/`): `JunctionArrivalsPage`, `JunctionPage` (shared console +
  local arrival-scene detour, same pattern as `OriginTravelPage`), `TrainPage`,
  `RouteManifestPage`, `CoachX7Page`, `BombayPage`, `LuggagePage`, `GhostStationPage` (handles
  solving, waiting-for-reveal, *and* the reveal itself inline — see below), `GhostRevealPage`
  (now mostly a fallback for direct links / dev browsing, since the real reveal shows inline on
  `GhostStationPage`), `RedemptionPage`, `NetworkPage` (uses the existing `NetworkMap`
  component), `LastTicketPage`, `FinalePage`, `ResultsPage`.

## Known architectural quirk: Ghost Station reveal routing

`gating.ts`'s `nextPathFor()` never routes to `/ghost-station/reveal` (screen 15) despite it
being listed in `screens.ts` — gating sends a team back to `/ghost-station` until
`ghost.revealed` is true. `GhostStationPage.tsx` handles this itself: if the team has already
solved `ghost-station` but the reveal hasn't landed, it shows an inline `WaitingForReveal`
component with a "check the match" button that calls `revealGhost()` + `refresh()`. Once
revealed, that same component shows the reveal content inline (Ghost vs non-Ghost framing)
instead of navigating to a route `nextPathFor` would never produce. `/ghost-station/reveal` as a
standalone route is effectively dead code for the real flow, kept only for direct links or
`VITE_DISABLE_GATING` dev browsing.

If this feels wrong on review, the cleaner fix would be adding a persisted "seen the reveal"
flag, but that was deliberately avoided to match the same minimal-state philosophy used for
origin-travel and junction-arrivals (local, one-time UI detours, not persisted state).

## What's NOT done / explicit scope cuts

- Puzzle 5, Puzzle 6, Ghost redemption, Network quorum, and Last Ticket now have playable, tested
  demo mechanics. Their real-event content remains undecided; see `ANSWER-KEY.md`.
- The demo Network requires two distinct non-Ghost contributors after reversal. Overlapping relay
  fragments let any two of three non-Ghost teams reconstruct `RESTORED`.
- The Last Ticket's six-digit demo proof is derived from each team's ticket digits and origin punch
  position, with the network's forward direction and X-7's +7 key. The real-event formula is open.
- Puzzle 3's route manifest is now a playable demo mechanic, but the real-event content remains
  undecided. The demo ticket hunt now uses physical team-labeled envelopes; other physical
  clue placements and designs remain undecided.
- `/train/manifest` presents the recovered slips, assembled route and passenger report as three
  responsive columns. It does not display the extracted answer or free step-by-step clues; the
  answer field unlocks after valid assembly, and the existing paid hints remain available.
  An incorrect slip after a valid start clears the route, briefly reveals an apparition and
  reshuffles the board; a wrong starting slip does not trigger a reset. Reduced motion uses a
  static apparition. This is a local puzzle interaction, not a server-enforced anti-guessing rule.
  The manifest backdrop reuses the homepage's 3D falling rain at lighter density, with splash
  collisions on visible panel tops and randomly timed, gentle lightning and optional synthesized
  thunder every 1–3 seconds. Sound follows the master sound setting; reduced motion freezes the rain and suppresses
  lightning but still permits thunder.
- `/train/bombay` presents the control record, equally styled poster advertisements and
  passenger report in responsive panels. All four corners have tiny loose folds, but only
  the bottom-left peels by dragging up-right (Enter/Space offers an automatic peel).
  Pointer clicks never peel. A folded-paper underside follows the drag; short gestures
  settle back, and only release after a deliberate drag completes the 1.1-second peel.
  There are no visible stage hints. The smaller unframed asterisk is disabled until peeled.
  The supplied `assets/art/source/damaged-poster.png` is revealed beneath the outer sheet,
  fitted without cropping or stretching, and reused as the live burn texture.
  Ignition waits for the image to load; a load failure shows an explicit reload message.
  The archive asterisk is a lighter: hold continuously
  for three seconds; early release, blur or hiding the tab cancels ignition. Once lit,
  a live Canvas burn consumes the paper over six seconds, with a charred ember edge,
  smoke and ash particles settling into MUMBAI. Reduced motion reveals the lettering
  without burning animation; renderer failure reports an explicit fallback.
  IMPERIAL TRADING HOUSE replaces the old initials giveaway. Paid hints explain peeling,
  the lighter and ash. Players still type their answer; server validation is unchanged.
- The real event's roster, team names, origin assignment, and real Ghost team choice are all
  still ⏳ in `ANSWER-KEY.md` §5 "Open decisions" — the demo uses Kabir Mehta as
  Ghost; this is **not** the real event's assignment mechanism (that's
  `organizer/assignment.ghostTeamId`, set by a real seed script, never hand-edited).
- `ANSWER-KEY.md` §4b has the full dry-run walkthrough (both Ghost and non-Ghost paths) with
  exact demo answers for every step, including the Junction's 6 combined fields.
- `npm run dry-run:emulator` is the full real-API + Firestore-rules run for all four replacement
  teams. It seeds its test environment and checks the
  complete journey, Network quorum, individual finale proofs, and first-winner behavior.

## Environment notes for next session

- `.env.local`'s `VITE_USE_FIREBASE_EMULATOR` was flipped to `true` during this session's dry
  run and has been restored to `false` (points at the real cloud test project
  `the-christmas-express`). Verify it's still `false` before assuming prod-like behavior
  locally.
- Playwright browser install fails in this environment (corporate proxy / self-signed cert
  blocks the Chromium download) — browser-based E2E dry runs are not available here. Use the
  `emulator-tests/` harness (`createTeamApi` + `createServices` against
  `firebase emulators:start`, with `FIRESTORE_EMULATOR_HOST` / `FIREBASE_AUTH_EMULATOR_HOST` /
  `GCLOUD_PROJECT` env vars set manually if not using `firebase emulators:exec`) instead, as was
  done this session.
- `npx tsx` works for ad-hoc scripts needing real TS module resolution without extensions; plain
  `node` only works for files written in the existing `.mjs`-with-explicit-`.ts`-extensions
  pattern (see `scripts/lib/demo-data.mjs`) — internal multi-hop relative imports inside `.ts`
  files fail under plain `node` even on Node 24's native type-stripping, because it won't
  resolve extensionless relative imports.
