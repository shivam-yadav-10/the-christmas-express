# The Christmas Express

## Hyderabad platform interlock

Origin travel uses an opacity-only entrance instead of the shared route slide.
The five supplied videos (`leaving-the-origin`, `beyond-the-glass`, `other-trains`,
`the-passenger-copy`, `the-junction`) replace the illustrated travel shots.
Advance on actual clip completion, preload the next clip, and hold the outgoing
frame until the next player starts with a 700ms dissolve. Clips are muted; existing
soundtrack is `origin-travel-trailer-music.mp3`, respecting master sound and yielding
the jukebox for the visit. Fade in to 25% over three seconds, duck to 12.5% on the
looping arrival reminder and fade out over 900ms on departure. Restore jukebox on
unmount; music playback errors expose Retry music. Preserve team captions/stamp,
skip reminder and exit fade.
Pause playback in hidden tabs; failures expose Retry/Skip. Reduced motion uses a
static Junction scene and immediate arrival reminder, with no videos mounted.
Keep outgoing shots opaque underneath incoming two-second fades to avoid brightness
dips. Use subdued cool grading on the stamp background, and fade departure out over
900ms before navigation; reduced motion bypasses these animations.

Hyderabad uses a dedicated responsive rail-inspection console, not the shared
two-column clue/answer presentation. Join connected click/tap/keyboard anchors from
the approach through four junction columns, then select one of 16 platform destinations.
Undo and erase allow corrections; drawing never reveals hidden damage.
Rails use smooth curves, recessed track beds, brass selection halos and illuminated anchors.
Check the completed route to run an inspection light for 450ms per segment (2.25 seconds total).
The first broken rail stops the train, remains marked for the current visit, and triggers
the same brief non-flashing `PuzzleGhost` apparition used by the archive puzzles.
Platform destinations shuffle after failures,
while rail topology and discovered damage stay fixed so teams learn from prior attempts.
Only one intact route exists; it always terminates at platform 4. Only successful
inspection illuminates its platform lamp. Hold the discovery for 2.4 seconds, then
replace the console with the centered instruction/answer panel. No visible hints or
bulletin. The final answer remains server-checked; downstream progression is unchanged.
Reduced motion skips train animation, apparition and discovery delay. Desktop uses a
horizontal diagram beside a 4-by-4 platform grid; phones use a vertical diagram with
the platform grid below, without horizontal scrolling.

> **Development Specification for GitHub Copilot**  
> GTCI Christmas Scavenger Hunt  
> Status: Ready for application design and implementation

## Five-clip trailer update

The Prologue puzzle uses `prologue-background.mp4` as a muted, seamless crossfading
background via the shared two-player loop. Preserve the readability scrim and vignette.
Reduced motion and playback failures restore the original platform illustration;
failures display a status message. Puzzle behavior and audio remain unchanged.
After the trailer clears, show a seven-second unobstructed background introduction:
fade in "The Boarding Call", then its introductory subtitle, fade the copy out and
automatically reveal the puzzle. Reduced motion and solved revisits bypass this introduction.

The envelope page uses `envelope-background.mp4` with the same muted crossfading
loop, readability layers and illustrated error/reduced-motion fallback. Its seven-second
opening fades in "Find Your Ticket", then the team-specific reservation subtitle,
before revealing the dispatch puzzle automatically. Reduced motion and completed
envelope revisits bypass the introduction. Ticket validation is unchanged.
After successful envelope verification, fade the scene out for 900ms before navigating.
The ticket page then fades in "Your Ticket", followed by "A place is yours. The destination
is not.", and automatically reveals the reservation after seven seconds.
The ticket page uses `ticket-background.mp4` as a fixed full-viewport muted crossfading
loop shared across its introduction and ticket reveal without restarting. Use the same
readability overlays and illustrated reduced-motion/error fallback as envelope.
Disable route slide transforms for both
pages; reduced motion bypasses fades and introductions, and completed ticket revisits
show the reservation immediately.
All three opening title/subtitle groups are centered against the full viewport,
independent of navigation height and page content gutters.

Global ambience uses a 0.11 track level (halved from 0.22), including the generated
fallback drone. The jukebox includes 20 numbered MP3 tracks. Save its current track
and playback position in tab-scoped session storage every second and on page hide,
visibility changes and provider cleanup. Restore on normal and hard refresh;
there is no reliable browser distinction. An explicit Restart playlist control
starts track 1 at 0:00. Restore position after media metadata loads, preserve
master sound/pause/volume preferences, respect autoplay restrictions and expose
storage failures in the jukebox panel.
Jukebox output applies a 0.5 gain after the saved user volume and
crossfade mix; existing volume preferences and slider range remain unchanged.
This attenuation does not change trailer music or puzzle effects.

The live Prologue, trailer replay and standalone trailer mockup share the five generated
eight-second clips, replacing illustrated shots. Require an explicit audio-enable action
before showing clips. During playback show only narration captions; reveal transport
controls on keyboard focus or pause/error. Frame the intro/outro with midnight railway
atmosphere, subtle mist and a brass reservation seal.
Play `trailer-music.mp3` continuously: fade from zero to 25% volume
over three seconds, then fade to 12.5% over three seconds at the closing title and keep
looping until exit. Fade out over 900ms before exit navigation. Replay rewinds the track
and repeats the fade-in. Add a subtle vignette. Retain pause, captions, skip, modal focus,
shared sound preferences, jukebox suspension, visible media errors and resource cleanup.
The two additional supernatural ending clips are excluded.

## Missing Coach haunted archive (implemented live)

The live `/train/luggage` and standalone preview share the approved archive
components. Fade in the train-jolt narration, let the corrupted control
record occupy the screen, and present four full-screen puzzle scenes:
spectral plate inspection, rotated dispatch reconstruction, a Morse signal
heading interpreted using the recovered dispatch, and an audio-visual musical
vault. Restore one original witness statement in the background per stage;
reveal all four in the existing three-column luggage layout only after the
vault opens. Keep manual manifest placement and transmitter-word extraction.
The preview has its own sound/motion controls and explicitly labeled review
navigation. It must not change team data, browser progress or server submission.
The live page uses shared sound/motion settings, has no scene-review bypass and
persists each completed instrument immediately in versioned per-team session storage
(`christmas-express.luggage-archive.v3:<teamId>`, values 0–4). Reload resumes the next
instrument; four recoveries open the dossier. Do not migrate old `luggage-record.v1`
stages because those belong to different instruments. Warn visibly on storage failure
while allowing current-page recovery. Already solved teams retain the completion screen.
The archive is a client-side UX gate; keep the existing paid hints, final server answer
validation and Ghost Station progression without extra database reads or writes.
Use smooth outgoing/incoming fades for each scene handoff rather than replacing
the board abruptly. Wrong submissions briefly reveal the same ghost treatment
and reset the active instrument, never earlier recovered records. Keep controls
locked during transitions/resets, clear timers on departure, and suppress scene
fades and the apparition in still mode. The signal alphabet must clearly pair
each letter with its own legible, non-wrapping dot/dash code at mobile widths.
The spectral ledger uses three ordered inspections per document: Violet reveals
only its symbol, Amber reveals its year only after that symbol, and Cold reveals
VOID/VALID only after the year. Keep recovered layers visible and use prominent,
high-contrast dates. Require all 24 documents checked; seven report VALID, but
only four authenticate. The 1886/split-key, 1900/crown and 1915/dotted-moon records
are false positives, intentionally requiring combination trials. Select documents directly;
accept only 1891/wave, 1897/key, 1903/moon and 1912/eye, preserving the existing
seal bridge in chronological order. Wrong combinations clear selections and
reshuffle small 9:16 portrait documents across safe scattered positions with
varied angles and offsets, but keep analysis visible. Preserve accessible touch
targets and avoid overlapping documents at mobile widths.
The dispatch seal has 12 interleaved symbol choices: the original six and
single-wave, split-key, dotted-moon, dotted-eye, ringed-star and notched-crown
lookalikes. Keep their SVG details distinct and their accessible names unique.
Do not arrange the accepted wave/key/moon/eye sequence as the first four choices;
variants must not authenticate in place of originals.
Use the supplied luggage-background.mp4 throughout the luggage experience,
cross-dissolving its loops, with coach-x7 still fallback for reduced motion/errors.
Do not explain the lens sequence, validity filtering or chronological sorting
in visible ledger copy. Keep its desk note atmospheric and unrevealed card dates
unlabelled; teams must deduce the mechanism from inspection, not instructions.
The vault uses an ivory/ebony one-octave piano with playable black keys and
computer-key shortcuts. Use soft piano harmonics, long overlapping decays and
subtle stereo room resonance. Highlight the matching keys during melody replay
(the latest direction replaces the ear-only presentation), without filling the
answer slots. Stop audio and highlights on sound-off or departure; preserve the
whole-phrase validation and ghost reset.
Vault transmission and piano play on explicit activation regardless of global
sound settings. During transmission only, immediately mute/pause jukebox playback
and yield ambience; restore on completion, failure or unmount according to
unchanged saved preferences. Global sound toggles do not interrupt the recording.
Use a 16-note melody including all five black-key shortcuts W/E/T/Y/U. Piano
shortcuts work throughout the active vault scene without requiring piano focus,
but must not intercept text entry, modified shortcuts or scene transitions.
Derive phrase indicators and completion gating from the melody length.
On correct dispatch-seal entry, visibly crack and separate the wax, release the
binding, and open the folder cover before enabling the torn-record puzzle beneath
it. Unfold the fragments smoothly rather than swapping screens immediately.
Lock the fragments while opening; still mode skips the animation.

## Passenger home update — 27 November 2026

Approved video backgrounds: the five live origin pages, Junction console and retained
mockups use their matching MP4s, sharing the boarding crossfade engine. Use muted automatic
playback without controls, matching still artwork for reduced motion/failures, and visible
error feedback. Live versions respect shared motion preferences.

The 2 December fresh test reset clears all team progress and shared journey state while
preserving identities, keys, device memberships, tickets, answers, rewards and schedule.
Previous-run local checkpoints are invalidated with Bombay v2 and luggage archive v3 keys.

After the Junction's shared authorization reaches green, fade through a 900ms full-screen
dark curtain into the platform video, waiting for playback or its still fallback.
First show a centered 6.5-second trailer beat: fade in "The line is clear.", then
"The signals have changed. The Express is waiting.", and fade out.
Reveal a narrower left-aligned departure announcement headed "Attention Passengers",
the green departure signal on the right and Board the Express directly below the
announcement, centered within its column. Omit the ticket-retention sentence.
Reduced motion bypasses the staged introduction.
Board the Express retains the existing guarded destination. The separate
boarding preview shares the design but disables boarding and does not change progress.
Both versions play the muted platform MP4 with overlapping 1.2-second loop crossfades.
Boarding closes a 900ms dark curtain before navigation. The manifest page fades in
without a route slide, presents its title and subtitle at viewport center, docks them
at the top after 6.5 seconds, then reveals puzzle panels at nine seconds. Keep panels
inert and rain collision surfaces disabled during the introduction; falling rain stays
visible without splashes against invisible panel borders. Reduced motion shows the
normal manifest layout immediately.
After a correct manifest report, fade the full viewport to the cinematic dark frame
over 900ms before guarded navigation. Reveal Bombay through the matching curtain,
without the generic route slide. Apply to switchboard and evidence visits; bypass
fades for reduced motion and do not navigate on rejected answers.
For a successful Bombay switchboard confirmation, close the same curtain over 900ms,
swap to the evidence puzzle under cover and reveal it over 900ms. Preserve weather
and session persistence; reduced motion bypasses both fades.
Play automatically without local playback controls, stop for reduced motion, and retain artwork
fallback and explicit video error feedback.

The live Junction puzzle uses the approved signal-cabin console: a platform dial/slider,
rotatable hour/minute wheels, approach compass, signal-position selector with lever,
coach letter/number wheels and individual ticket-letter slots in the existing origin order.
Mouse/touch dragging follows continuously and settles smoothly; retain keyboard and button
alternatives and reduced-motion behavior. Passenger instructions have warm static Christmas
border lights, the actual team's ticket stamp, and the existing Jaipur backup telegram.
Keep existing server answer validation, shared completion/refresh, and departure navigation.
The standalone interactive mockup remains available and shares presentation components but
never validates or persists progress.

The Junction introduction runs automatically for 24 seconds over the looping
`platform-night.mp4` background with three narrative captions. Keep the treatment minimal,
without a signal-box graphic, Arrival notes or a progress bar.
Skip intro or Escape reveals the final Go to the Junction console action, not an automatic
navigation. Reduced motion shows the platform still and final scene immediately;
playback failures fall back to that still with a status message.
Reuse this introduction on `/junction/arrivals` without playing it twice when
continuing to `/junction`. Existing shared completion bypass and console behavior remain intact.
Use a matching full-viewport dark curtain across the travel-to-Junction layout swap:
900ms closing fade, hold until the incoming video plays or reports its still fallback,
then 900ms reveal. Cover navigation too; start intro timing only when ready.
Reduced motion bypasses the curtain.
Apply the same closing/ready/reveal sequence when Go to the Junction console opens
the puzzle, including from `/junction/arrivals`; disable repeat clicks during exit.
Stage the console entrance from background readiness: reveal the top introduction
after the 900ms curtain fade, fade it in over 1.8 seconds, then reveal the puzzle and
passenger dispatches at five seconds with a 1.6-second fade. Keep hidden instruments
out of keyboard navigation. Reduced motion and previews bypass staging.

The post-origin journey is a 40-second automatic cinematic, with five eight-second shots:
assigned-origin departure, rain-dark carriage-window travel, converging train lights,
the existing departure-letter ticket stamp, and a foggy Junction arrival. Reuse generated
artwork with restrained parallax, rain and mist. Skip journey and Escape reveal the final
arrival screen with the stamp reminder; only Arrive at the Junction advances the guarded
route. Reduced motion presents a static arrival and stamp immediately. Provide Journey
notes as a text alternative, focus the final action, stop timers on departure, and avoid
advancing shots in hidden tabs. Preserve sound preferences without introducing new audio
or database reads.

The post-login hub is an animated midnight station with the Express, warm carriage windows and
a journey map. It first opens after the trailer and Prologue; returning logins go home. Teams
can return from puzzles and use Continue journey to resume at the guarded current objective.
Show completed stops and the current objective, but keep future stop names and links concealed
in mist. Include the verified ticket, remaining hint balance, earned clues and trailer replay.
The public landing and login designs remain unchanged. Global sound and reduced-motion choices
apply throughout. This hub is navigation and presentation, not an extra puzzle or progress step.

The approved home art direction is a live, handcrafted 3D miniature, not a treated photograph:
a midnight-blue and black heritage train with weathered fittings, a textured station, amber lamps and
restrained Christmas greenery. Frame it trackside in three-quarter view, with the locomotive
on the right and carriages receding behind the welcome text. Fine-pointer movement gently
shifts the camera; touch scrolling remains native. Reduced motion freezes both camera and
steam, steadies lamps and suppresses lightning and figures. Heavy slanting rain, distant lightning
(single smooth pulses, first starting at four active scene seconds and then 29 seconds apart),
lamp flicker and occasional ghostly window silhouettes
provide mystery without gameplay clues or rapid flashing. Rain uses independently scattered
depth layers, varied streak lengths/speeds/slopes and depth testing. Setup raycasts stop
drops at the first surface and orient small impact sprays to the roofs, boiler or platform;
reduced motion suppresses those sprays. No additional audio is introduced.
The camera tracks the travelling train through a looping station scene: wheels and connecting
rods turn in sync while station tiles pass at 0.42 world units per active second. Trackside
rain contacts, lamps and halos follow the moving tiles; reduced motion resets travel to still.
Very low ambient fill and near-black, rough platform/ground materials contrast with bright amber
lantern cores, soft halos and narrow downward lamp pools. Keep the platform largely in shadow
for horror ambience rather than a blue floodlit surface; lightning briefly adds cool illumination.
The Three.js scene loads only on home, releases GPU resources on departure and pauses
when offscreen or in a hidden tab. A graphics failure must not block journey navigation.

## Approved direction update — 26 November 2026

These decisions supersede conflicting story and gameplay details in the original specification
below. They describe the **intended event**, not a claim that the current demo implements them all.
The user stopped before specifying the remaining puzzle content and technical implementation.

### Story and tone

- The opening is intense horror-mystery, remaining frightening until the full finale reframes it.
  At an unnamed station a train arrives with no driver or visible passengers. Shadowy figures appear
  on the platform. The doors open, but the board requires clearance before boarding.
- The trailer stays on the platform, lasts approximately 60–90 seconds, and has frequent scares,
  atmospheric dread, unsettling glimpses and aggressive horror. Brief blood or injury imagery is
  acceptable, but not explicit gore. Show a content warning at its start and let players skip it;
  offer a spoiler-free recap only on request. The trailer contains no puzzle information. Preserve
  the global sound setting, optional sound and reduced-motion behavior.
- The railway worker who once helped deliver Christmas wishes has died. Their forgotten wish was
  for the Express to return to their abandoned station one last time. A railway employee opened
  the package long ago while trying to fulfill the wish, but the line was already closed and the
  request remained unfinished.
- The train's outdated automated system is following that request. Its damaged messages and safety
  systems make a caring mission appear sinister. The extra passenger record is the worker's old
  employee record, kept active by the system. Package 1225-XMAS contains the delivery manifest
  and the worker's written wish.
- The supernatural is real: some spirits guide players, while hostile spirits want to trap the
  train and passengers at the abandoned station. The Express itself reaches the station and
  fulfills the wish, although players do not learn this until the full finale. Restoring the network
  and canceling the override allows it to escape. GTCI is this year's destination for the letters
  and wishes; the teams receive personalized digital tickets and a shared celebratory message.

### Participation and competition

- Plan for approximately 2.5 hours, combining fixed release times and individual progress gates.
  Use a few meaningful trips for envelopes, posters and discoveries, with most puzzles digital.
- The Prologue cipher is shared by every team, is intended to take 5–10 minutes, and reveals a
  railway command for boarding clearance. The exact command and envelope handoff are not finalized.
- One team unknowingly carries the Ghost role. Starting in its origin puzzle, several mandatory,
  ordinary-looking instructions from the train's system collectively trigger the diversion.
  These actions drive the story and shared transitions without penalizing other teams.
- At the Ghost Station, wait for all active teams before revealing anonymously that one team's
  ticket carried the command. An organizer may override the wait. The team learns its role only
  when its private restoration challenge begins. Its identity stays private; its completion is
  shown as an anonymous system restoration.
- Other teams exchange network fragments by speaking directly, just as at the Junction. They work
  on the network while the Ghost team completes restoration. The Ghost team then receives the
  reconstructed network and remains eligible for the final race. Once both shared requirements
  are complete, the Last Ticket opens simultaneously to ready teams; later teams join when ready.
- Progressive hints carry a time penalty, with the amount and timing rules to be determined after
  playtesting. A first valid finish is provisional: the organizer announces the final result later.
  The app records finish times and hint use but displays no winner or leaderboard to players.
- Each team sees a spoiler-free arrival after finishing. The full finale opens automatically once
  all active teams have finished, with an organizer override if needed. The Ghost team's final
  ticket privately acknowledges its role as route restorer.

### Implementation status

The demo has not yet implemented the anonymous server-side Ghost role, all-active-team barriers,
parallel network contributions, synchronized full finale, approved 5–10 minute command puzzle,
or real-event content. The existing Firestore rules expose the Ghost assignment and shared
identity to signed-in players; merely hiding a name on screen does not provide privacy. These
requirements need a trusted coordination and private-role design, tested together with the
organizer controls and existing demo progress. Hint penalty amounts and competition timing remain
undecided; no penalty should be calculated until those rules are approved.

## 1. Product Vision

**The Christmas Express** is a desktop-first, story-led, digital + physical Christmas scavenger hunt for GTCI.

The experience should feel like an interactive railway mystery, not a collection of unrelated puzzles.

**Core premise:** Every Christmas Eve, the Christmas Express carries letters, wishes, gifts, and memories across India. This year the route has been deliberately changed, Coach X-7 has vanished, and the delivery manifest telling Christmas where to go is missing.

**Core narrative principle:** Every team begins somewhere different. No team ever holds the complete route. The train only reaches its destination when people combine what they know.

### Design tone

- Indian railway nostalgia + premium Christmas mystery
- Cinematic but playful
- High-energy and collaborative
- India-first cultural familiarity without requiring railway or Christmas trivia
- Desktop-first
- Strong digital/physical crossover
- Competitive, but collaboration is structurally required

## 2. Game Structure

The game contains:

1. **Prologue** — The Boarding Call, not counted as a main puzzle
2. **Puzzle 1** — The Five Departures
3. **Puzzle 2** — The Junction
4. **Puzzle 3** — The Vanishing Destination
5. **Puzzle 4** — The Bombay Diversion
6. **Puzzle 5** — The Missing Coach
7. **Puzzle 6** — The Ghost Station
8. **Brutal Challenge 1** — The Great Indian Railway Network
9. **Brutal Challenge 2** — The Last Ticket
10. **Finale** — Arrival at GTCI

Expected scale: approximately **10–15 teams**, ideally **3–5 players per team**.

## 3. Core Game Objects

These objects must persist across the story and should not be treated as disposable puzzle props.

### Physical team envelope

Each team receives a physical envelope after completing the Prologue.

Suggested contents:

- Team railway ticket
- Assigned origin
- Team code / QR
- Coach and seat information
- Route colour
- Railway stamp
- Punched positions or marks
- Luggage tag
- Hidden metadata used in later puzzles

Repeated instruction throughout the game:

> **KEEP THIS TICKET.**

### Christmas Express 1225

The shared train all teams eventually board.

### Coach X-7

A mysterious locked coach visible in the train interface from Puzzle 2 onward. It becomes central to the diversion mystery.

### Package 1225-XMAS

A package carried aboard Coach X-7. Its seal is discovered broken. It ultimately contains the Christmas delivery manifest.

### Ghost Passenger team

One normal participating team unknowingly receives a fraudulent replacement ticket. The team must **not know** its role in advance.

The team is never intentionally sabotaging the game. Its valid identity is being used as a carrier for an illegitimate route command.

## 4. Narrative Progression

| Stage | Player Question | Story Reveal |
|---|---|---|
| Prologue | How do we board? | Earn the physical ticket |
| Puzzle 1 | Why are we starting separately? | Each origin carries one departure instruction |
| Puzzle 2 | How do we leave The Junction? | Teams must collaborate and board one shared train |
| Puzzle 3 | Where are we going? | The Express has been deliberately diverted |
| Puzzle 4 | Where did the diversion happen? | Mumbai, 20:47; Coach X-7 was authorized |
| Puzzle 5 | What happened to X-7? | The coach and opened package were removed |
| Puzzle 6 | Who enabled the diversion? | One innocent team unknowingly carried the fraudulent ticket |
| Brutal 1 | How do we restore the route? | Teams rebuild the network while Ghost Passengers reverse the override |
| Brutal 2 | Where does Christmas belong? | Everything collected points back to GTCI |
| Finale | What was the journey really about? | Different beginnings become one shared arrival |

---

# 5. Prologue — The Boarding Call

## Story purpose

Start every team together, provide a quick win, then split them into different routes through a physical reveal.

## Opening scene

The site opens on a dark railway platform.

- Frozen railway clock
- Distant whistle
- Flickering departure board
- Christmas Express 1225 cannot depart because passenger reservations are missing

All teams see the same simple puzzle.

## Common puzzle

Use a deliberately easy decoding puzzle that resolves to:

`CHRISTMAS`

Target solving time: **2–4 minutes**.

After success:

```text
BOARDING CLEARANCE GRANTED

Your reservation has been located.

Digital tickets are not accepted aboard this service.

Find the envelope bearing your team name.
```

## Physical reveal

Teams locate their envelopes.

Each ticket reveals one of five origins:

- Hyderabad
- Mumbai
- Kolkata
- Jaipur
- Goa

Teams should immediately notice that other teams have different origins.

---

# 6. Puzzle 1 — The Five Departures

Presentation update (27 November): all five origins use their generated full-page station
artwork with accessible code-rendered puzzle objects and a compact midnight answer panel.
Hyderabad uses a brass departure board; Mumbai a local timetable and paper ticket clue;
Jaipur a five-signal lever cabin; Kolkata a flashlight letter search; Goa a postcard with taped
wave-height luggage stickers. Interaction update: Goa's draggable stickers must be arranged
shortest wave first to unlock typing (Left/Right keys provide a keyboard alternative).
Mumbai's four digit wheels must match the missing time before typing is enabled.
Jaipur's visible interlock diagram requires all red levers down, yellow halfway, and green
up before the signal answer is allowed. Kolkata replaces direct typing with a mouse flashlight:
Seven letters, including three decoys (R, M, L), are randomly scattered within separate regions of the dark printing. Hovering,
touching, or keyboard-focusing a letter permanently reveals it for that visit. The compass
stays disabled until all seven distinct letters have been found. The player discards the three decoys and assembles four letters
into a direction and selects it. Leaving the search area does not erase discoveries.
Moving other interactions out of their correct configuration relocks the answer.
Local unsolved interactions reset on reload, while
solved revisits retain completion. These are UX prerequisites, not server-side authorization.
Underlying answers, hint penalties, rewards and progression remain unchanged; hint wording
now describes the new controls. Artwork is decorative, with responsive loading and the existing placeholder
on failure. Origin entrance: centered headline fade, subtitle fade, reading pause, glide to
the normal layout, then a slow puzzle/answer reveal. The opening pauses for 0.9 seconds,
fades each text block over 2.7 seconds with a gap, holds for at least 4.5 seconds, glides
over 3.15 seconds with word-position interpolation from center to left alignment, and
settles before a 4.5-second sine-eased reveal from transparent. Soft dark mist behind the
introduction preserves readability in both positions.
Controls stay inert until the reveal;
reduced motion presents the final layout immediately. New object/scene animations remain
deferred. Standalone mockups remain available
through `testing materials/origin-previews.html` and are not connected to live submissions.

## Story purpose

Give teams distinct beginnings and create five pieces of information required at Puzzle 2.

Assign approximately 2–3 teams per origin.

## Hyderabad — The Platform That Doesn't Exist

### Mechanic

Departure board deduction.

Visible platform numbers omit one number. Train 1225 has `Platform Changed`.

### Solution

`PLATFORM 4`

### Hidden metadata

- Punch position: 4
- Symbol: Charminar arch
- Route colour: Amber
- Hidden word: BEGIN

## Mumbai — The Last Local

### Mechanic

Departure-time sequence.

Example:

```text
20:03
20:21
20:39
20:57
??:??
```

Ticket clue: `+18`

### Solution

`21:15`

### Hidden metadata

- Punch position: 9
- Symbol: Film reel
- Route colour: Red
- Hidden word: AFTER

## Kolkata — The Misprinted Ticket

### Mechanic

Mirrored/reversed ticket information.

The ticket appears incorrectly printed until viewed from the opposite side or digitally flipped.

### Solution

`EAST`

### Hidden metadata

- Punch position: 2
- Symbol: bridge
- Route colour: Blue
- Hidden word: READ

## Jaipur — The Broken Signal

### Mechanic

Railway signal deduction.

Teams identify the only safe departure signal and manipulate the digital signal lever.

### Solution

`GREEN`

### Hidden metadata

- Punch position: 7
- Symbol: Jaipur lattice
- Route colour: Green
- Hidden word: ONLY

## Goa — The Postcard With No Sender

### Mechanic

Digital + optional physical postcard. Wave heights determine the ordering of luggage-sticker information.

### Solution

`COACH X-7`

### Hidden metadata

- Punch position: 5
- Symbol: postcard stamp
- Route colour: Turquoise
- Hidden word: MARKED

## End state

Each origin train departs and gradually bends toward the same unnamed station.

---

# 7. Puzzle 2 — The Junction

## Story purpose

Reveal that the five journeys are parts of the same system and force the first major cross-team collaboration.

## Arrival

Every origin train stops at an unnamed station.

Display a live arrival board showing origin status but **not team answers**.

```text
HYDERABAD   ARRIVED
MUMBAI      ARRIVED
KOLKATA     ARRIVED
JAIPUR      ARRIVED
GOA         ARRIVED

DEPARTURES
NONE
```

Then reveal:

> Five trains arrived carrying five instructions.  
> No passenger holds the complete departure order.  
> Only one Christmas Express can leave.

## Shared control panel

Teams must collectively enter:

```text
PLATFORM      4
DEPARTURE     21:15
APPROACH      EAST
SIGNAL        GREEN
COACH         X-7
```

Correct inputs alone are insufficient.

Display:

`AUTHORIZATION INCOMPLETE`

## Ticket-letter layer

The five origin tickets contribute letters in a specified order:

| Origin | Letter |
|---|---|
| Kolkata | E |
| Mumbai | N |
| Goa | T |
| Hyderabad | E |
| Jaipur | R |

Result:

`ENTER`

## Completion

Railway signal animation:

`RED -> YELLOW -> GREEN`

Announcement:

> Yaatrigan kripya dhyaan dein...  
> Christmas Express 1225 is now ready for departure.  
> Please retain your original tickets. They will be inspected again.

All five maps merge into one shared Christmas Express route.

---

# 8. Puzzle 3 — The Vanishing Destination

## Story purpose

Change the mystery from “board the train” to “where is this train actually going?”

## Scene

Teams enter the common train UI.

Visible elements:

- moving landscape
- coach map
- old railway clock
- luggage racks
- locked Coach X-7
- electronic destination display

The destination display fails:

```text
NEXT STOP          █████████
FINAL DESTINATION  █████████
ROUTE STATUS       ERROR
```

## Puzzle

Teams reconstruct a corrupted route manifest using stations, arrival/departure data, and visual clues.

The live demo presents recovered slips, the assembled route, and passenger instructions in three
responsive columns. Free on-screen copy does not give the starting slip or matching rule. Stamps
appear on filed records; the answer field unlocks once the route is assembled without displaying
the extracted word. After a valid start, a wrong subsequent slip clears the file and reshuffles
the board during a ghostly interruption (static for reduced motion). The existing optional paid
hints remain available. The interaction is client-side and does not prevent determined guessing.

The solved route is geographically absurd.

System response:

```text
ROUTE EFFICIENCY: 31%
DISTANCE: EXCESSIVE
IRREGULAR ROUTING DETECTED
```

A hidden extraction produces:

`DIVERTED`

## Reveal

```text
CURRENT ROUTE
MANUALLY OVERRIDDEN

CHRISTMAS EXPRESS 1225 HAS BEEN DIVERTED
```

Coach X-7 briefly reacts:

```text
COACH X-7
SIGNAL DETECTED

PACKAGE 1225-XMAS
```

Then access disappears.

---

# 9. Puzzle 4 — The Bombay Diversion

## Story purpose

Identify where the route changed and introduce evidence that a valid passenger token was involved.

Railway Control recovers:

```text
ROUTE CHANGE      20:47
AUTHORIZATION     UNKNOWN
ORIGIN STATION    ██████
CAMERA ARCHIVE    DAMAGED
```

## Mechanic

Before viewing the evidence, teams restore an eight-switch archive circuit using only
its indicator feedback. Confirming an incorrect configuration triggers a ghostly
interruption, resets the switches and shuffles their positions. A correct confirmation
reveals the evidence and its existing paid hints; the switchboard has no hints or
separate server submission. Its team-specific unlock lasts for the browser tab session
and is a client-side experience gate, not server-enforced authorization. If session
storage is unavailable, the page warns that the unlock may not survive refresh.
Both Bombay stages use a rain-on-glass background with the manifest storm's
1–3-second lightning and optional thunder. Reduced motion leaves the glass static
and suppresses flashes.

The live demo presents the control record, four recovered advertisements and passenger report
in responsive panels. All four corners have equally small loose folds; only dragging the
bottom-left corner up-right peels the outer poster. Enter or Space offers a keyboard peel.
Pointer/touch clicks must not trigger peeling. Show a shaded folded underside following
the drag, return short or cancelled drags to rest, and complete only on release past
the threshold with a 1.1-second peel-away.
Remove visible stage hints while retaining nonvisual status announcements. The smaller
asterisk has no circle or button background and is disabled until peeling completes.
The supplied `assets/art/source/damaged-poster.png` sits beneath it, fitted without
cropping or stretching. The live burn uses that same loaded image and fit so ignition
does not switch artwork. Disable ignition until the image loads and report load failures
with a reload message.

The archive asterisk is a lighter. After peeling, hold it with pointer, touch, Enter or
Space for three uninterrupted seconds. Early release, focus loss or tab hiding resets
ignition. A completed hold starts an automatic real-time Canvas burn: spreading irregular
ember front, blackened edges, smoke and drifting ash. Paper is consumed over six seconds;
ash settles into lettering by 9.5 seconds. Reduced motion skips the animated burn.
Canvas failures expose a warning and static recovered lettering. No flashing is used.

The outer advertisement now reads IMPERIAL TRADING HOUSE, removing the previous initials
giveaway. Optional paid hints cover the corner, lighter and ash. Players type the final
identifier themselves; the server answer remains:

`MUMBAI`

Do **not** require Bollywood trivia.

## Control log reveal

```text
20:47:08  MANUAL ROUTE REQUEST
20:47:11  SIGNAL OVERRIDE ACCEPTED
20:47:14  COACH X-7 AUTHORIZED
20:47:18  PASSENGER TOKEN VERIFIED
```

A Lost Property QR reveals:

```text
PACKAGE 1225-XMAS
SEAL STATUS: BROKEN
```

Introduce four visible credentials:

- Conductor
- Engineer
- Courier
- Controller

Briefly flicker a fifth record:

`UNKNOWN PASSENGER`

Then remove it.

---

# 10. Puzzle 5 — The Missing Coach

## Story purpose

Physically remove the central mystery object and establish that the plan started before The Junction.

## Opening event

The virtual train jolts violently.

```text
COACH A       CONNECTED
COACH B       CONNECTED
COACH C       CONNECTED
PANTRY        CONNECTED
COACH X-7     SIGNAL LOST
```

Coach X-7 has been disconnected.

## Puzzle

Reconstruct X-7's luggage manifest through a logic-grid deduction.

The live board presents four luggage tags and a crew register beside the recovered
statements. Players drag tags to handlers or select a tag and handler with touch or
keyboard. A correct manifest reveals a broken-seal receipt; players read the stamps
in crew order, append the receipt's suffix and type the transmitter word. The board
is a local gate; the final report uses the existing server validation and paid hints.

Fields can include:

- package origin
- intended destination
- weight
- colour
- loading sequence
- handler
- seal status

Players establish:

- Package `1225-XMAS` is not part of the legitimate manifest
- It was loaded before the Express reached The Junction
- Its seal was already broken

X-7's emergency beacon points to an abandoned railway line rather than a registered station.

## End state

The Christmas Express changes course to follow the beacon.

---

# 11. Puzzle 6 — The Ghost Station

## Live arrival presentation

Play the supplied four `ghost-station-01` through `ghost-station-04` MP4s on entry,
following actual media completion rather than fixed timers. Present a clean
full-screen film with narrative captions matching the previous trailer's 15dvh
bottom spacing. Reveal transport only on keyboard focus or playback error;
support Escape skip, explicit Retry/Skip errors and hidden-tab playback suspension.
Hold outgoing frames until incoming playback starts, then dissolve over 700ms.
A 900ms viewport curtain covers the swap to the puzzle, opening only after the
background video or explicit still fallback is ready. Use the supplied
`ghost-station-background.mp4` with overlapping loops behind the four instruments.
Reduced motion skips the film and uses `ghost-station.png`. Previously solved
teams retain the existing waiting/reveal flow. Temporarily yield background audio
during the muted film; no new soundtrack or generated speech is added.

## Story purpose

Recover Coach X-7, reveal what is inside Package 1225-XMAS, and expose the unwitting Ghost Passenger team.

## Scene

The normal map disappears.

The train enters an unregistered line and finds an abandoned platform.

Suggested sign:

`NO SERVICE SINCE 1997`

Coach X-7 sits on a siding.

It contains the opened package.

## Four-instrument archive (implemented live)

The former seven-strip ARCHIVE reconstruction is replaced by the approved
interactive design study. The live route and standalone preview share the same
instrument components; live gameplay has no review selectors or scene bypasses.

1. **Counterfeit coin:** find the one heavy coin among nine with exactly two
   equal-group weighings, then commit it. Changing or clearing pans levels the
   scale without erasing readings or refunding a weighing. An incorrect
   commitment shows the shared ghost, resets that attempt and changes the heavy coin.
   The solved coin supplies a numbered ferry permit.
2. **Classic ferry:** boatman plus one cargo token only. Wolf/Goat and
   Goat/Cabbage cannot be left unattended. Unsafe crossings reset this
   instrument, retaining the permit. Completed final delivery order (not a
   temporary landing subsequently undone by a return) combines with permit and
   team variant to select three uniquely solvable seven-queen anchors.
3. **Seven queens:** three fixed witnesses and four movable queens. No shared
   row, column or diagonal. The sole completion exposes seven column emblems,
   read from Row 1 to Row 7.
4. **Meridian lock:** align those emblems from outer ring to inner. Rings 2/4/6
   carry 1/3/5 in the same direction; rings 1/3/5/7 are independent.
   Alignment opens the aperture and reveals a team-specific seven-letter word.

Team numbers 1–4 use LANTERN, WHISTLE, SIGNALS, SIDINGS respectively; the four
instrument variants repeat cyclically for later team numbers. Server answer
variants are keyed by actual team ID. The revealed word must be submitted using
the normal server-checked AnswerForm before the existing shared reveal can run.
No automatic completion or client-only progression is introduced.

Completed instruments and evidence save immediately in tab-scoped sessionStorage
under `christmas-express.ghost-station.v1:<teamId>`, separate from preview data.
Current scene and final opened message survive reload; unfinished attempts restart.
Invalid/unavailable storage shows an explicit warning. Reduced motion removes
transitions and crossing waits. The arrival film and shared reveal rules remain.

New seeds contain the team-specific answer hashes. Existing test projects must
run `scripts/update-ghost-station-answers.mjs --key "<external service account>"`
for a dry run, then add `--apply`. This updates only the Ghost Station answer
document, not progress, tickets, assignment or shared state.

One chosen team's ticket instead returns:

```text
ACCESS RESTORED

WELCOME BACK,
AUTHORIZED PASSENGERS
```

Then:

```text
ROUTE OVERRIDE TOKEN
X07-00-[TEAM CODE]

MATCH FOUND
```

## Ghost Passenger reveal

The selected team learns at the same time as everyone else that its ticket enabled the route diversion.

Immediately clarify:

> Your ticket opened the false route.  
> But you did not create it.  
> Someone needed a valid team to carry an invalid command.  
> **They chose you.**

The team is **not** a deliberate saboteur.

## Retrospective evidence

Earlier clues now make sense:

- Their envelope said `REPLACEMENT TRAVEL DOCUMENTS`
- Puzzle 1 briefly displayed `SECONDARY AUTHORIZATION ACCEPTED`
- Junction submission silently enabled the override
- Their ticket number appeared partly hidden in the Mumbai log

## Package reveal

Package 1225-XMAS contains the Christmas delivery manifest.

Its destinations are not cities. They are people.

Core line:

> The Express can travel forever. It simply no longer knows where Christmas belongs.

One final section of the manifest remains missing.

---

# 12. Ghost Passenger Redemption — Reverse the Override

The Ghost Passenger team receives a private challenge.

Their physical ticket contains both:

1. The route-override command
2. A hidden cancellation sequence

Their private instruction:

```text
YOUR TICKET OPENED THE FALSE ROUTE.

HIDDEN WITHIN IT IS THE COMMAND THAT CAN CLOSE IT.

RECOVER THE ORIGINAL RESERVATION BEFORE THE FINAL SIGNAL.
```

They remain fully eligible to win.

They must not be punished or excluded.

The other teams require their reversal command to restore the Christmas Express route.

---

# 13. Brutal Challenge 1 — The Great Indian Railway Network

## Story purpose

Bring back cross-team cooperation at much larger scale while the Ghost Passenger team completes its redemption mission.

## Mechanic

Each team receives a different encrypted part of India's Christmas railway network.

Possible information fragments:

- route segment
- station codes
- signal order
- timestamps
- connection rules
- direction
- missing link

No team can reconstruct the network alone.

The game should not explicitly say “collaborate.” Puzzle 2 should have taught players how incomplete information works.

## Parallel dependency

Two things must be completed:

### Other teams

Reconstruct the correct railway network.

### Ghost Passenger team

Reverse the fraudulent route authorization.

Both are required.

## Reveal

The reconstructed network shows all restored routes converging on:

`GTCI`

The Christmas Express was not travelling away from the players.

It was trying to get back to them.

---

# 14. Brutal Challenge 2 — The Last Ticket

## Story purpose

Make every major clue and physical object from the entire journey relevant one final time.

No new external clues should appear.

Message:

> Everything required to finish this journey has already travelled with you.

Teams must combine:

- physical envelope
- original ticket
- origin
- Puzzle 1 Departure Token
- Junction command
- route manifest
- 20:47 evidence
- Coach X-7 data
- Package 1225-XMAS
- Ghost Station archive
- railway network
- restored authorization
- accumulated hidden metadata

## Final extraction model

- Ticket punches determine character positions
- Origin metadata establishes order
- Railway network supplies direction
- Coach X-7 supplies the final key

Require two submissions:

```text
FINAL DESTINATION   [____________]
PROOF CODE          [______]
```

The intended destination is:

`GTCI`

The proof code must be derived and team-specific so players cannot bypass the puzzle by simply guessing GTCI.

First valid destination + proof-code submission wins.

---

# 15. Finale — Arrival

Everything goes dark.

A distant train whistle plays.

Signal sequence:

`RED -> YELLOW -> GREEN`

Announcement:

> Yaatrigan kripya dhyaan dein...  
> Christmas Express 1225...  
> **is arriving on Platform GTCI.**

Every station on the journey illuminates and the restored railway network converges on GTCI.

The final package opens and reveals the participating team names.

## Ghost Passenger resolution

Their corrected ticket shows:

```text
STATUS
CLEARED

ROLE
ROUTE RESTORERS
```

Narration:

> They boarded carrying the command that broke the route.  
> They arrived carrying the command that restored it.

## Final message

> You spent the day trying to discover where the Christmas Express was going.
>
> Goa was never the destination.  
> Mumbai was never the destination.  
> Kolkata wasn't either.
>
> There was never one final city.
>
> Christmas is not something that simply arrives at a place.
>
> It arrives in the conversations between puzzles.  
> In the teammate who spotted what everyone else missed.  
> In another team sharing the clue you couldn't solve alone.  
> In a room full of people trying to beat each other and somehow helping each other get there anyway.
>
> **THE CHRISTMAS EXPRESS HAS ARRIVED.**
>
> **Merry Christmas, GTCI.**

## Final team ticket

```text
CHRISTMAS EXPRESS

PASSENGERS   [TEAM NAME]
ORIGIN       [ASSIGNED ORIGIN]
DESTINATION  GTCI
STATUS       ARRIVED

THANK YOU FOR TRAVELLING.
```

---

# 16. Functional Requirements

## Team state

Each team needs server-persisted state for at least:

- team ID
- team name
- assigned origin
- original ticket metadata
- Ghost Passenger boolean/role flag stored privately
- current puzzle
- solved puzzles
- attempts
- hints used
- puzzle timestamps
- collected metadata
- final proof-code material
- completion time

## Puzzle configuration

Avoid embedding puzzle-specific logic directly into page components.

Prefer structured configuration/data models for:

- puzzle title
- story copy
- unlock condition
- variant/origin
- public clue content
- answer validator reference
- completion copy
- metadata reward
- physical clue fallback

## Security boundary

Never expose in normal frontend-readable data:

- accepted answers where avoidable
- final proof-code formula
- Ghost Passenger team identity before reveal
- hidden route-override state
- organizer-only fallback solutions
- other teams' private progress

## Physical clue fallback

Every physical clue must have an organizer-triggered digital fallback in case it is damaged, removed, inaccessible, or discovered too early.

## Collaboration robustness

- Use 2–3 teams per origin where team count permits
- Do not require one specific team to be online for everyone to progress
- Store origin-level verified outputs separately from individual team progress
- Organizer should be able to force-release a missing origin token if operationally necessary

---

# 17. Suggested Frontend Screens

Create or adapt reusable routes/screens for:

1. Landing / login
2. Prologue
3. Physical-envelope instruction
4. Team ticket reveal
5. Origin puzzle
6. Origin travel animation
7. Junction arrival board
8. Junction collaboration console
9. Shared train interior/dashboard
10. Route manifest puzzle
11. Bombay evidence investigation
12. Coach X-7 status
13. Luggage-manifest puzzle
14. Ghost Station
15. Ghost Passenger reveal variant
16. Ghost Passenger private redemption puzzle
17. Great Indian Railway Network
18. Final Vault / Last Ticket
19. Arrival finale
20. Completion / results
21. Organizer dashboard

---

# 18. Visual System

## Overall

Use a consistent design language:

- Midnight navy / charcoal base
- Deep Indian Railways-inspired red accents
- Warm Christmas gold
- Signal green
- Parchment / aged ticket cream
- Subtle metallic detail

## Motifs

- Indian railway clocks
- Mechanical departure boards
- punched tickets
- luggage labels
- platform signage
- route maps
- signal lamps
- coach diagrams
- railway stamps
- Christmas lights integrated into railway infrastructure

## Avoid

- Generic Santa graphics everywhere
- Cartoon train aesthetics
- Excessive snow effects
- Christmas clip art
- Overly corporate presentation layouts
- Dense paragraphs during cinematic sequences

---

# 19. Audio Guidance

Audio must be optional and **off by default**.

Potential cues:

- distant train whistle
- platform ambience
- soft carriage movement
- signal clicks
- departure-board flip sound
- controlled radio static
- announcement chime

Recurring announcement opener:

> **Yaatrigan kripya dhyaan dein...**

Do not rely on audio to convey information required to solve a puzzle.

---

# 20. Narrative Guardrails

1. The Ghost Passenger team must not know its role before the reveal.
2. The reveal must happen simultaneously for that team and the broader game.
3. Never frame the team as deliberate workplace saboteurs.
4. Give them a redemption mission immediately.
5. Keep them fully eligible to win.
6. Every major puzzle must advance the central mystery.
7. Earlier “decorative” information should become meaningful later.
8. Physical ticket materials must remain relevant through the finale.
9. Cross-team cooperation must be required but resilient to absence.
10. Do not rely on obscure Christmas, Bollywood, city, or Indian Railways trivia.
11. The difficulty should come from logic, observation, connections, communication, and recall.
12. The final proof code must prevent guessing `GTCI` from bypassing the Final Vault.

---

# 21. Implementation Order for GitHub Copilot

Do **not** attempt to implement the entire game in a single pass.

## Phase 1 — Inspect and map existing application

Before modifying code:

- inspect project structure
- identify existing authentication/team session implementation
- identify Firebase/Firestore integration
- identify reusable puzzle components
- identify routing
- identify existing admin functions
- identify any reusable code from The Lost Light

Produce a short implementation map before code changes.

## Phase 2 — Build the narrative shell

Implement only:

- game-level theme
- Christmas Express navigation/status model
- team ticket component
- shared journey state
- placeholder puzzle routing
- reusable cinematic story scene component

Do not build real puzzle validators yet.

## Phase 3 — Implement Prologue + Puzzle 1

Create an end-to-end vertical slice:

```text
LOGIN
  -> PROLOGUE
  -> COMMON EASY PUZZLE
  -> ENVELOPE INSTRUCTION
  -> TICKET REVEAL
  -> ORIGIN ASSIGNMENT
  -> ORIGIN PUZZLE
  -> VERIFIED DEPARTURE TOKEN
  -> TRAVEL TO THE JUNCTION
```

Test all five origin variants.

## Phase 4 — Implement Puzzle 2

Build:

- origin arrival status
- shared Junction state
- five control inputs
- verified origin outputs
- ticket-letter extraction
- ENTER authorization
- transition to shared Christmas Express

## Phase 5 — Implement Puzzles 3–6 sequentially

For each puzzle:

1. Implement narrative transition
2. Implement puzzle UI
3. Add validation
4. Persist progress
5. Add hints
6. Add physical fallback
7. Add metadata needed later
8. Test refresh/re-entry

Do not move to the next puzzle until the current one passes its end-to-end test.

## Phase 6 — Ghost Passenger logic

Only after Puzzle 1–5 are stable:

- privately assign exactly one eligible team as Ghost Passengers
- ensure its early UI differences are subtle
- keep role hidden from normal client-readable state if technically possible
- implement simultaneous reveal
- implement private Reverse the Override challenge

## Phase 7 — Endgame

Implement:

- Great Indian Railway Network
- global completion conditions
- Ghost Passenger reversal dependency
- Last Ticket
- final destination + proof-code validation
- winner timestamp
- finale animation

---

# 22. Testing Checklist

## Story flow

- [ ] All teams start with the same Prologue
- [ ] Physical envelope instruction appears only after Prologue completion
- [ ] Five origins render correctly
- [ ] Origin outputs are distinct and valid
- [ ] All origins converge at The Junction
- [ ] Puzzle 2 requires cross-origin information
- [ ] Shared train UI appears after Junction completion
- [ ] Coach X-7 remains visible and locked until story events require it
- [ ] Diversion reveal occurs only after Puzzle 3 completion
- [ ] Mumbai evidence supports the 20:47 reveal
- [ ] X-7 disappears only at Puzzle 5
- [ ] Ghost Passenger reveal cannot happen prematurely
- [ ] Ghost Passenger team receives redemption flow
- [ ] Great Indian Railway Network depends on multiple teams
- [ ] Final Vault requires both destination and proof code
- [ ] Finale records winner correctly

## Resilience

- [ ] Browser refresh preserves progress
- [ ] Returning on another allowed session behaves correctly
- [ ] Physical clue fallback works
- [ ] Missing origin can be organizer-overridden
- [ ] Repeated invalid submissions are rate-limited or controlled
- [ ] Teams cannot read hidden role information from normal UI/API responses
- [ ] Direct navigation cannot skip puzzle gates
- [ ] Completion timestamps are server-derived where possible

## Accessibility and UX

- [ ] Mobile layout tested
- [ ] Desktop layout tested
- [ ] Reduced-motion mode available
- [ ] Colour is never the only signal
- [ ] Audio is optional
- [ ] Puzzle text remains readable against cinematic backgrounds
- [ ] All waiting states explain what the player should do next

---

# 23. Definition of Done

The Christmas Express is ready for live testing when:

- A test team can complete the entire journey from login to arrival
- All five origin paths work
- Junction collaboration works with multiple test sessions
- Progress survives refreshes
- The Ghost Passenger identity stays hidden until Puzzle 6
- The redemption path works
- The final network can only complete under intended collaboration rules
- The Final Vault cannot be bypassed by guessing GTCI
- Organizer fallbacks work
- No puzzle-critical secrets are visibly embedded in normal frontend content
- The finale records finish order reliably

---

# 24. Instruction to GitHub Copilot

When implementing this specification:

1. **Inspect the existing repository first.**
2. Reuse working infrastructure and components where appropriate.
3. Do not rewrite unrelated working code.
4. Preserve current deployment and Firebase configuration.
5. Keep puzzle answers and Ghost Passenger information out of normal client-readable state wherever the current architecture permits.
6. Prefer reusable puzzle primitives over eight one-off page implementations.
7. Keep game content/config separate from generic application logic.
8. Implement incrementally using the phases above.
9. After each phase, run the project build/tests and fix regressions before continuing.
10. Do not invent missing office locations, team names, physical clue placements, Firebase credentials, or production secrets. Represent undecided values using explicit placeholders.

**Start by inspecting the repository and producing the Phase 1 implementation map. Do not implement later phases until the current architecture and reusable components have been identified.**
