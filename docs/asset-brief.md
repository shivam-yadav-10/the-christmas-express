<!-- Generated from src/art/manifest.ts by `npm run art:brief`. Edit the manifest, not this file. -->

# Art brief

The game ships with coded placeholders. This brief lists every image to generate (or commission). Each one drops in without code changes.

## How it works

1. Generate an image from its prompt below (any image tool, or a designer). Ask for the size listed.
2. Save the raw file as `assets/art/source/<id>.png` (or `.jpg`/`.webp`). The `source` folder is not committed.
3. Run `npm run art:optimize`. It writes `assets/art/<id>.avif`, `<id>.webp` and smaller `<id>@1280w` style copies for phones and laptops.
4. Reload the app. The placeholder is replaced; layouts do not move because every placeholder has the same aspect ratio.

Check what is missing at any time with `npm run art:status`.

## Rules for every image

- **Style:** Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail.
- **Avoid:** No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).
- **Lettering is added in code.** Leave signs, labels and tags blank so text stays crisp, translatable and correct.
- **Keep text areas calm.** Where an image sits behind a headline, keep that area darker and low in detail.
- **Palette:** midnight navy `#0a0f1f`, railway red `#a3192b`, Christmas gold `#d9a441`, signal green `#2fbf71`, parchment `#f3e6c8`.
- **One look:** generate related images in the same session or with the same style reference so the platform, junction and finale feel like one world.
- **No real people.** Silhouettes at most. No real buildings or logos beyond the generic landmarks described.

## Preparing the files

- Run `npm run art:optimize` rather than exporting by hand. It keeps AVIF (smallest) and WebP (widest support) at 640, 1280, 1920 and 2560 pixel widths where the source is large enough.
- Aim for each image under about 400 KB at 1920 wide. Transparent images keep their transparency.
- Seamless strips and textures: place two copies edge to edge to check the join before saving.

## Index

| Id | Title | Size | Transparent | Seamless | Task |
|---|---|---|---|---|---|
| `platform-night` | Night platform (Prologue backdrop) | 2560 × 1440 | no | no | 7 |
| `train-exterior` | Christmas Express 1225 (exterior) | 2400 × 900 | yes | no | 10 |
| `train-interior-back` | Train interior: view through the windows | 2560 × 1440 | no | no | 13 |
| `train-interior-room` | Train interior: compartment frame | 2560 × 1440 | yes | no | 13 |
| `train-interior-front` | Train interior: foreground details | 2560 × 1440 | yes | no | 13 |
| `landscape-farmland` | Passing landscape: farmland | 4096 × 1024 | no | yes | 10 |
| `landscape-town` | Passing landscape: small town | 4096 × 1024 | no | yes | 10 |
| `landscape-hills` | Passing landscape: forested hills | 4096 × 1024 | no | yes | 10 |
| `origin-hyderabad` | Origin: Hyderabad | 1920 × 1080 | no | no | 9 |
| `origin-mumbai` | Origin: Mumbai | 1920 × 1080 | no | no | 9 |
| `origin-kolkata` | Origin: Kolkata | 1920 × 1080 | no | no | 9 |
| `origin-jaipur` | Origin: Jaipur | 1920 × 1080 | no | no | 9 |
| `origin-goa` | Origin: Goa | 1920 × 1080 | no | no | 9 |
| `junction-station` | The Junction (unnamed station) | 2560 × 1440 | no | no | 11 |
| `coach-x7` | Coach X-7 | 2000 × 800 | yes | no | 13 |
| `package-1225-xmas` | Package 1225-XMAS | 1200 × 900 | yes | no | 14 |
| `ghost-station` | The Ghost Station | 2560 × 1440 | no | no | 17 |
| `finale-gtci` | Arrival (finale) | 2560 × 1440 | no | no | 21 |
| `texture-parchment` | Texture: ticket parchment | 1024 × 1024 | no | yes | 7 |
| `texture-envelope` | Texture: envelope kraft paper | 1024 × 1024 | no | yes | 7 |
| `texture-luggage-tag` | Texture: luggage tag card | 1024 × 1024 | no | yes | 8 |

## Assets

### `platform-night` · Night platform (Prologue backdrop)

- **Type:** Full-frame backdrop
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/platform-night.webp` and `.avif` (see "Preparing the files")
- **Used in:** Landing, Login, Prologue (task 7)
- **Alt text:** A deserted railway platform at night, strung with fairy lights, looking down the tracks toward a distant headlight.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A deserted Indian railway platform at night on Christmas Eve, camera at the platform edge looking down the tracks toward a distant glowing headlight and faint steam. An ornate wooden station canopy with a carved scalloped valance, hung with warm fairy lights and a pine garland with red bows. A round brass station clock wrapped in a holly wreath, its hands stopped just before midnight. A yellow Indian railway station board with the name weathered away, a luggage trolley with a leather trunk, low drifting mist, a few sparse snowflakes. Keep the left third of the frame calm and dark for headline text. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** The coded scene on the landing page is the reference. Keep the vanishing point right of centre.

### `train-exterior` · Christmas Express 1225 (exterior)

- **Type:** Isolated object, transparent background
- **Size:** 2400 × 900 (8:3)
- **Files:** `assets/art/train-exterior.webp` and `.avif` (see "Preparing the files")
- **Used in:** Origin travel, Junction, Train dashboard (task 10)
- **Alt text:** The Christmas Express: a classic Indian passenger train in maroon and cream with glowing windows and a brass star.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Side view of the Christmas Express 1225, a classic Indian Railways passenger train: a locomotive and three coaches in deep maroon and cream with brass trim, warm glowing windows, a pine garland along the roofline, a small brass star on the front of the locomotive, soft steam. Isolated on a fully transparent background, even soft lighting, no ground, no motion blur. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Keep all coaches the same height so they can be cropped into separate coaches. Leave the side panels plain.

### `train-interior-back` · Train interior: view through the windows

- **Type:** Parallax layer
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/train-interior-back.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard (parallax, farthest layer) (task 13)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. The night countryside as seen from inside a moving train window: distant hills, small village lights, a few passing lamp posts, soft motion haze, a glow of dawn-blue at the horizon. Wide, calm and slightly blurred, so it can sit behind a window frame. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Parallax layer 1 of 3. Full frame, no train parts visible.

### `train-interior-room` · Train interior: compartment frame

- **Type:** Parallax layer, transparent background
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/train-interior-room.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard (parallax, middle layer) (task 13)
- **Alt text:** The inside of a vintage railway carriage with wood panelling and three large windows.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. The inside of a vintage Indian railway carriage, seen straight on: dark polished wood panelling, brass fittings, deep red velvet bench seats, three large rectangular window openings that are fully transparent, warm lamp light, a few pine sprigs and fairy lights tucked along the window frames. The window areas must be transparent. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Parallax layer 2 of 3. The windows are transparent cut-outs showing train-interior-back.

### `train-interior-front` · Train interior: foreground details

- **Type:** Parallax layer, transparent background
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/train-interior-front.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard (parallax, nearest layer) (task 13)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Foreground details of a railway carriage on a fully transparent background: a brass luggage rack along the top with suitcases and parcels, a hanging brass lamp, swinging luggage tags on strings, a pine garland draped across the top edge. Leave the centre of the frame empty. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Parallax layer 3 of 3. Objects hug the top and bottom edges; the middle stays clear.

### `landscape-farmland` · Passing landscape: farmland

- **Type:** Seamless horizontal strip, must tile seamlessly
- **Size:** 4096 × 1024 (4:1)
- **Files:** `assets/art/landscape-farmland.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard, origin travel (task 10)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A long horizontal strip of moonlit Indian farmland at night: flat fields, a few palm trees, a distant farmhouse with a warm window, a low line of hills, thin mist. The left and right edges must match exactly so the strip repeats seamlessly. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Seamless horizontal loop. Test by placing two copies side by side.

### `landscape-town` · Passing landscape: small town

- **Type:** Seamless horizontal strip, must tile seamlessly
- **Size:** 4096 × 1024 (4:1)
- **Files:** `assets/art/landscape-town.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard, origin travel (task 10)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A long horizontal strip of a small Indian town at night seen from a train: rooftops, a temple spire, a mosque dome, a church with a lit star, shop signs as blurred coloured glows, strings of fairy lights between buildings. The left and right edges must match exactly so the strip repeats seamlessly. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Seamless horizontal loop.

### `landscape-hills` · Passing landscape: forested hills

- **Type:** Seamless horizontal strip, must tile seamlessly
- **Size:** 4096 × 1024 (4:1)
- **Files:** `assets/art/landscape-hills.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard, origin travel (task 10)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A long horizontal strip of dark forested hills at night: layered ridgelines fading into mist, a distant river catching moonlight, a lone signal lamp glowing amber. The left and right edges must match exactly so the strip repeats seamlessly. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Seamless horizontal loop.

### `origin-hyderabad` · Origin: Hyderabad

- **Type:** Full-frame backdrop
- **Size:** 1920 × 1080 (16:9)
- **Files:** `assets/art/origin-hyderabad.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 1 (Hyderabad) (task 9)
- **Alt text:** A grand arched monument with four slender minarets lit up at dusk beside a railway platform.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Hyderabad at blue hour: a grand four-minaret arched monument in warm stone, lit from below in amber, with a quiet railway platform and signal lamps in the foreground, strings of fairy lights between old lamp posts, soft haze. Amber and gold accents. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Origin colour: Amber. The arch is the origin symbol.

### `origin-mumbai` · Origin: Mumbai

- **Type:** Full-frame backdrop
- **Size:** 1920 × 1080 (16:9)
- **Files:** `assets/art/origin-mumbai.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 1 (Mumbai) (task 9)
- **Alt text:** A rain-slicked suburban railway platform at night with the lit glow of an old cinema in the background.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Mumbai suburban railway platform at night just after rain: wet reflective platform, a local train arriving as streaks of warm light, an old cinema marquee glowing red in the background with a film reel shaped lamp, strings of fairy lights under the platform shelter. Red and gold accents. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Origin colour: Red. The film reel is the origin symbol.

### `origin-kolkata` · Origin: Kolkata

- **Type:** Full-frame backdrop
- **Size:** 1920 × 1080 (16:9)
- **Files:** `assets/art/origin-kolkata.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 1 (Kolkata) (task 9)
- **Alt text:** A large steel bridge over a wide river at night, with lamps reflected in the water.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Kolkata at night: a huge steel cantilever bridge over a wide river, a tram crossing in the distance, lamps and fairy lights reflected in the water, a quiet platform with wrought iron pillars in the foreground. Cool blue light with warm gold lamp accents. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Origin colour: Blue. The bridge is the origin symbol.

### `origin-jaipur` · Origin: Jaipur

- **Type:** Full-frame backdrop
- **Size:** 1920 × 1080 (16:9)
- **Files:** `assets/art/origin-jaipur.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 1 (Jaipur) (task 9)
- **Alt text:** A rose-sandstone railway station with carved lattice windows, lit warmly at night.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A rose-pink sandstone railway station in Jaipur at night: carved jali lattice windows glowing warm gold, arched cloisters, a signal gantry with one green lamp lit, pine garlands and fairy lights along the arches. Pink stone against deep navy sky, green accents. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Origin colour: Green. The lattice is the origin symbol.

### `origin-goa` · Origin: Goa

- **Type:** Full-frame backdrop
- **Size:** 1920 × 1080 (16:9)
- **Files:** `assets/art/origin-goa.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 1 (Goa) (task 9)
- **Alt text:** A quiet coastal railway platform at night with palm trees, a lighthouse and a calm turquoise sea.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A quiet Goan coastal railway halt at night: palm trees leaning over a small platform, a whitewashed church and a lighthouse beam on the horizon, calm turquoise sea catching moonlight, fairy lights strung between palms, a lone postbox. Turquoise and gold accents. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Origin colour: Turquoise. A postcard stamp is the origin symbol (added in code).

### `junction-station` · The Junction (unnamed station)

- **Type:** Full-frame backdrop
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/junction-station.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 2 (task 11)
- **Alt text:** A foggy railway junction where many tracks converge beneath a signal gantry hung with lights.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A foggy railway junction at night: five tracks converging into one beneath a tall signal gantry with red, yellow and green lamps, pine garlands and fairy lights hung along the gantry, a blank station name board, wet rails reflecting light, five distant headlights arriving from different directions. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Five tracks arrive from five directions. Leave the station board blank.

### `coach-x7` · Coach X-7

- **Type:** Isolated object, transparent background
- **Size:** 2000 × 800 (5:2)
- **Files:** `assets/art/coach-x7.webp` and `.avif` (see "Preparing the files")
- **Used in:** Train dashboard, Puzzles 3 to 6 (task 13)
- **Alt text:** A dark, weathered railway coach with a heavy padlocked door and a faint blue light in its windows.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A single dark, weathered railway coach seen from the side: peeling maroon paint with worn brass fittings, a heavy chain and padlock across the door, frost on the glass, a faint cold blue light glowing inside the windows. Isolated on a fully transparent background. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Leave the side panel plain; the "X-7" stencil is added in code.

### `package-1225-xmas` · Package 1225-XMAS

- **Type:** Isolated object, transparent background
- **Size:** 1200 × 900 (4:3)
- **Files:** `assets/art/package-1225-xmas.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzles 4 and 6, Finale (task 14)
- **Alt text:** A brown paper parcel tied with a red ribbon, its wax seal cracked open.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A brown paper parcel tied with string and a red satin ribbon, a large red wax seal visibly cracked in half, a blank cream luggage label tucked under the string, a few gold dust sparkles. Isolated on a fully transparent background, soft light from above. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Keep the label blank; its text is added in code.

### `ghost-station` · The Ghost Station

- **Type:** Full-frame backdrop
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/ghost-station.webp` and `.avif` (see "Preparing the files")
- **Used in:** Puzzle 6, Ghost reveal (task 17)
- **Alt text:** An abandoned railway platform in fog, with an old sign and a dark coach waiting on a siding.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. An abandoned railway platform lost in fog at night: cracked paving, a rusted hanging sign with its lettering gone, flickering lamps, overgrown ivy on iron pillars, a lone dark coach waiting on a siding in the distance with a faint blue glow, a single forgotten garland of fairy lights still faintly lit. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Leave the hanging sign blank; "NO SERVICE SINCE 1997" is added in code.

### `finale-gtci` · Arrival (finale)

- **Type:** Full-frame backdrop
- **Size:** 2560 × 1440 (16:9)
- **Files:** `assets/art/finale-gtci.webp` and `.avif` (see "Preparing the files")
- **Used in:** Finale (task 21)
- **Alt text:** A grand railway platform glowing with warm lights as a train arrives at night.

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. A grand railway platform at night, every light switched on: the canopy dressed in thousands of warm fairy lights and garlands, gold light spilling across the wet platform, a train arriving with its headlight, a soft glow of anticipation. Warm, dignified and joyful, not cartoonish. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Warmer and brighter than platform-night; the same composition so the arrival feels earned.

### `texture-parchment` · Texture: ticket parchment

- **Type:** Seamless texture, must tile seamlessly
- **Size:** 1024 × 1024 (1:1)
- **Files:** `assets/art/texture-parchment.webp` and `.avif` (see "Preparing the files")
- **Used in:** Tickets, reservation slip (task 7)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Seamless tileable texture of aged cream railway ticket card: fine paper fibres, faint warm stains, extremely subtle horizontal print lines. Flat even lighting, no creases, no text. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Must tile on both axes.

### `texture-envelope` · Texture: envelope kraft paper

- **Type:** Seamless texture, must tile seamlessly
- **Size:** 1024 × 1024 (1:1)
- **Files:** `assets/art/texture-envelope.webp` and `.avif` (see "Preparing the files")
- **Used in:** Envelope screens (task 7)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Seamless tileable texture of warm brown kraft paper with visible fibres and a little tonal variation. Flat even lighting, no folds, no text. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Must tile on both axes.

### `texture-luggage-tag` · Texture: luggage tag card

- **Type:** Seamless texture, must tile seamlessly
- **Size:** 1024 × 1024 (1:1)
- **Files:** `assets/art/texture-luggage-tag.webp` and `.avif` (see "Preparing the files")
- **Used in:** Luggage tags, clue cards (task 8)
- **Alt text:** _decorative, hidden from screen readers_

**Prompt**

> Premium cinematic illustration with painterly realism, like a high-end animated film background. Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail. Seamless tileable texture of off-white manila luggage tag card stock, slightly worn, fine fibres, a hint of age. Flat even lighting, no text. No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, no corporate look, no recognisable faces (silhouettes only, if any people at all).

**Notes:** Must tile on both axes.

## Drawn in code (no image needed)

Signal lamps, tickets and punch holes, stamps, split-flap boards, the railway clock, coach diagrams, fairy lights, route lines and icons, and the India network map are all coded in the app.

The network map deliberately draws no national border: it shows only the cities and routes the game needs.
