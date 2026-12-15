# The Ghost Station — Firefly Video Prompts

Create **four trailer clips**, followed by **one looping gameplay background**.
Each prompt is self-contained and ready to paste into Adobe Firefly.

**Integration status:** all five supplied videos are wired into `/ghost-station`.
The arrival plays four clips sequentially with readiness-aware dissolves, captions
at the previous trailer's height, hidden-until-focused transport and Escape skip.
A full-screen curtain bridges the final clip to the looping puzzle background.
Reduced motion bypasses the film and shows `ghost-station.png`.

## Generation settings and reference

- Format: **16:9 landscape**, highest available resolution, preferably 1920 × 1080 or higher.
- Duration: **8 seconds per trailer clip**, or the nearest supported duration.
- Background: longest supported duration, ideally 8–10 seconds.
- Generate without audio. Music, captions and sound effects will be added separately.
- Reference image: **`assets/art/source/ghost-station.png`**.
- Use the image as the visual reference for all shots; for the background, use it
  as the starting frame where supported.
- For new camera angles or the coach interior, use the image as a style reference
  rather than forcing its exterior composition into the shot. If necessary,
  generate a matching still first, then animate that still.
- Use a previous clip's final frame as the next starting frame only when the
  framing genuinely continues. Otherwise use a gentle editorial dissolve later.

### Visual continuity

Preserve the reference's deserted heritage Indian station: cracked stone platform,
ivy-covered iron columns, weathered timber canopy, rusted hanging sign, distant
signal gantry, warm amber lanterns and sparse Christmas garlands with faded red
ribbons and small warm bulbs. Cold blue-grey fog surrounds a weathered dark
blue-green passenger coach on the siding, with a pale cream stripe and a few
icy-blue windows.

The station feels forgotten, not destroyed. Christmas decorations are remnants,
not a cheerful festival. Keep movement restrained, materials realistic and lighting
consistent. No snow, modern metro architecture or fantasy portals.

### Story boundary

The luggage puzzle has established that X-7 is transmitting a beacon down an
abandoned line. This sequence follows that signal to an unregistered station,
finds the disconnected coach and discovers the opened package inside it.

**Do not reveal** the Ghost Passenger's identity, ticket authorization, route
override token, archive answer, delivery-manifest contents or final destination.
There is no villain to identify in these clips.

## Clip 1 — The Line That Is Not on the Map

**Filename:** `ghost-station-01-unregistered-line.mp4`

**Reference:** `ghost-station.png` for atmosphere, trackside architecture and coach design.

```text
Eight-second photorealistic cinematic railway mystery, 16:9 landscape. View forward through the rain-speckled end window of an old Indian overnight passenger train moving very slowly along a forgotten branch line at night. The dark window frame remains subtly visible at the edges. Rusted rails curve through low blue-grey mist toward the abandoned heritage station seen in the reference image. Through the fog, a timber platform canopy, ivy-covered iron columns and a few dim amber lanterns gradually become visible. Sparse old Christmas bulbs glow beneath the canopy. Slow, steady forward movement with barely perceptible carriage vibration; no fast travel or abrupt turns. End with the deserted platform emerging clearly enough to recognise, while the train remains outside it. Match the reference image's cold blue-grey atmosphere, warm lanterns, realistic weathering and restrained supernatural unease. One continuous shot, no internal cuts, no fade to black, no generated captions, no readable text, no people, no faces, no apparitions, no flashing lights.
```

**Website caption, not generated in the video:**

> The beacon leads beyond the last registered line.

## Clip 2 — No Service Since 1997

**Filename:** `ghost-station-02-forgotten-platform.mp4`

**Reference:** `ghost-station.png`; preserve the station's structural details.

```text
Eight-second photorealistic cinematic railway mystery, 16:9 landscape. On the deserted heritage Indian railway platform from the reference image, make a very slow eye-level forward dolly beneath its weathered timber canopy. Pass ivy-wrapped iron columns, cracked damp paving and warm amber lanterns. Sparse Christmas garlands and faded red ribbons hang overhead. Low blue-grey fog moves gently across the tracks. A large rusted blank station sign hangs in the upper-left area; preserve its rectangular shape without generating any lettering. The distant signal gantry is barely visible through the mist. Toward the end of the shot, reveal part of a stationary weathered dark blue-green passenger coach with a pale cream stripe on the siding to the right. It has no locomotive attached and no people around it. Slow controlled camera, subtle ribbon movement, consistent warm lantern light, deep cool shadows, realistic abandoned station atmosphere. One continuous shot, no internal cuts, no opening or closing fade, no readable text, no numbers, no people, no ghosts, no sudden movement or lightning.
```

**Website caption, not generated in the video:**

> No service since 1997.

Keep the generated sign blank. Add this text as an ordinary caption or a tracked
overlay later; do not rely on Firefly to render it accurately.

## Clip 3 — The Missing Coach

**Filename:** `ghost-station-03-coach-found.mp4`

**Reference:** `ghost-station.png`; match the coach, platform and blue window light.

```text
Eight-second photorealistic cinematic railway mystery, 16:9 landscape. Slow sideways tracking shot along the isolated passenger coach on the right-hand siding in the reference image. Preserve its weathered dark blue-green body, pale cream stripe, rain-stained metal and dim icy-blue windows. The coach is stationary and disconnected, with a visible empty coupling at its end and no locomotive attached. Warm amber light from the abandoned platform lanterns catches the wet metal while low blue-grey fog drifts around the wheels. Move gradually toward the coach's slightly open end doorway. The doorway reveals a narrow empty vestibule with one dim amber interior light; it does not open or close during the shot. End close to the threshold, still outside. Keep distant ivy-covered columns and faded Christmas decorations consistent with the reference station. Realistic scale, restrained camera motion, no people, no silhouettes or reflections of people, no generated coach numbers, no readable writing, no dramatic flashes, no cuts or fades.
```

**Website caption, not generated in the video:**

> X-7. Disconnected. Still transmitting.

Do not ask Firefly to generate the X-7 lettering; identify it through the caption.

## Clip 4 — The Broken Seal

**Filename:** `ghost-station-04-opened-package.mp4`

**Reference:** station image for colour and materials; use a matching interior still
if Firefly needs an image-to-video starting frame.

```text
Eight-second photorealistic cinematic railway mystery, 16:9 landscape. Interior of the stationary vintage Indian passenger coach found at the abandoned station in the reference image. Dark worn teak panels, tarnished brass fittings, dusty luggage racks and a narrow rain-streaked window. Cold blue-grey station light enters through the window, balanced by one dim amber carriage lamp. On a wooden luggage shelf rests a medium kraft-paper parcel, already opened, its cut twine and broken red wax seal lying beside it. Inside are aged folded papers, but their contents and writing are never visible. A small old railway transmitter beside the parcel has one steady, very faint amber indicator light. Make a slow gentle camera push toward the broken seal and opened parcel. A paper edge lifts slightly in a draught; nothing opens by itself and no object floats. End holding on the physical evidence, with the papers still unreadable. Restrained dread, grounded realism, consistent blue-green and amber palette. No people, hands, ghosts, readable text, numbers, symbols, answers, logos, rapid flashing, cuts or fade to black.
```

**Website caption, not generated in the video:**

> The package is here. Its seal was already broken.

The parcel is Package 1225-XMAS, but its label should be added separately if needed.
Do not show its contents clearly or introduce an identity reveal.

## Gameplay Background — The Station Waits

**Filename:** `ghost-station-background.mp4`

**Starting-frame reference:** **`assets/art/source/ghost-station.png`**.

This is a quiet environment plate behind the puzzle, not a fifth trailer shot.
Return to the reference's exterior station composition after the package close-up.

```text
Animate the supplied reference image into a photorealistic cinematic looping background, 16:9 landscape. Preserve its exact station layout and framing: weathered timber canopy overhead, rusted blank hanging sign toward the upper left, ivy-covered iron columns at the edges, cracked stone platform, distant signal gantry, sparse Christmas garlands with faded red ribbons and warm bulbs, and the isolated dark blue-green passenger coach with a cream stripe on the right-hand siding. Locked-off camera: absolutely no dolly, zoom, pan, tilt, handheld shake or reframing. The coach and all architecture remain completely stationary. Animate only a thin layer of slow blue-grey fog near the rails, extremely subtle ivy and ribbon movement, and faint moisture glints on the platform. Keep amber lanterns and cold blue window illumination steady, with no flicker or exposure changes. Maintain the reference's dark, low-contrast central space for readable puzzle overlays and keep visual activity near the edges. Continuous restrained ambient motion suitable for a seamless loop, with similar beginning and ending states. No new objects, no people, no silhouettes, no ghosts, no moving train, no doors opening, no text or numbers appearing, no lightning, flashes, cuts, transitions or fades. No audio.
```

## Export and review checklist

- Export the five MP4s using the filenames above into `assets/art/source`.
- Watch each clip for morphing rails, bending columns, changing coach windows,
  accidental figures and invented text. Regenerate visibly unstable shots.
- Keep all clips at the same aspect ratio, frame rate and colour treatment.
- Leave a short stable hold at the end of each trailer clip for later dissolves.
- Trailer shots need not loop. The background must tolerate repeated playback;
  inspect its end-to-start seam and use an overlap dissolve later if necessary.
- Keep important subjects in the central area where practical. The wide station
  image may crop on portrait screens; captions should be separate responsive HTML.
- No baked-in captions, music, black bars, watermarks or title cards.
- Later integration should retain Skip and a reduced-motion still alternative.
  These prompts create media only; they do not change game progress or the puzzle.
