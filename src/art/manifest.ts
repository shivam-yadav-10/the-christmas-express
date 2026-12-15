/**
 * Every image the game needs, in one place. The asset brief (docs/asset-brief.md)
 * is generated from this file, so the prompts, sizes and names never drift.
 *
 * Plain data only (no imports, no enums) so Node can read it directly in scripts.
 *
 * To add real art: put `assets/art/<id>.webp` (and `.avif`) in the repo. Until a file
 * exists, the coded placeholder with the same aspect ratio is shown instead.
 */

export type ArtKind = 'backdrop' | 'layer' | 'object' | 'tile' | 'texture';
export type PlaceholderVariant = 'scene' | 'tracks' | 'coach' | 'interior' | 'strip' | 'texture' | 'parcel';

export interface ArtAssetDefinition {
  /** File base name: assets/art/<id>.webp */
  id: string;
  title: string;
  kind: ArtKind;
  /** Recommended size of the largest file, in image pixels. Also sets the aspect ratio. */
  width: number;
  height: number;
  /** Needs a transparent background (WebP or AVIF with alpha). */
  transparent: boolean;
  /** The image repeats seamlessly left to right (or on both axes for textures). */
  tileable: boolean;
  placeholder: PlaceholderVariant;
  /** Accent colour for the placeholder, as a hex string. */
  tint?: string;
  /** Alt text for the image. Decorative images use an empty string. */
  alt: string;
  usedIn: string;
  /** The task in implementation.md that first shows it. */
  task: number;
  prompt: string;
  notes?: string;
}

/** Shared direction, pasted before every prompt. */
export const ART_STYLE =
  'Premium cinematic illustration with painterly realism, like a high-end animated film background. ' +
  'Indian railway nostalgia meets a mysterious Christmas Eve: midnight navy and charcoal base, ' +
  'deep Indian Railways red accents, warm Christmas gold lamp light, a touch of signal green, aged parchment cream. ' +
  'Christmas lives inside the railway world (fairy lights on canopies and signals, pine garlands, wreaths, ribbons, brass stars). ' +
  'Soft volumetric haze, gentle light halos around lamps, subtle brass and metallic detail.';

/** Shared exclusions, pasted after every prompt. */
export const ART_AVOID =
  'No text, lettering, numbers, logos or watermarks anywhere (all lettering is added in code). ' +
  'No cartoon trains, no clip-art Santa, no reindeer, no cheerful snowmen, no heavy snowfall, ' +
  'no corporate look, no recognisable faces (silhouettes only, if any people at all).';

export const ART_ASSETS = [
  {
    id: 'platform-night',
    title: 'Night platform (Prologue backdrop)',
    kind: 'backdrop',
    width: 2560,
    height: 1440,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#f1cf7a',
    alt: 'A deserted railway platform at night, strung with fairy lights, looking down the tracks toward a distant headlight.',
    usedIn: 'Landing, Login, Prologue',
    task: 7,
    prompt:
      'A deserted Indian railway platform at night on Christmas Eve, camera at the platform edge looking down the tracks toward a distant glowing headlight and faint steam. ' +
      'An ornate wooden station canopy with a carved scalloped valance, hung with warm fairy lights and a pine garland with red bows. ' +
      'A round brass station clock wrapped in a holly wreath, its hands stopped just before midnight. ' +
      'A yellow Indian railway station board with the name weathered away, a luggage trolley with a leather trunk, low drifting mist, a few sparse snowflakes. ' +
      'Keep the left third of the frame calm and dark for headline text.',
    notes: 'The coded scene on the landing page is the reference. Keep the vanishing point right of centre.',
  },
  {
    id: 'train-exterior',
    title: 'Christmas Express 1225 (exterior)',
    kind: 'object',
    width: 2400,
    height: 900,
    transparent: true,
    tileable: false,
    placeholder: 'coach',
    tint: '#a3192b',
    alt: 'The Christmas Express: a classic Indian passenger train in maroon and cream with glowing windows and a brass star.',
    usedIn: 'Origin travel, Junction, Train dashboard',
    task: 10,
    prompt:
      'Side view of the Christmas Express 1225, a classic Indian Railways passenger train: a locomotive and three coaches in deep maroon and cream with brass trim, warm glowing windows, ' +
      'a pine garland along the roofline, a small brass star on the front of the locomotive, soft steam. ' +
      'Isolated on a fully transparent background, even soft lighting, no ground, no motion blur.',
    notes: 'Keep all coaches the same height so they can be cropped into separate coaches. Leave the side panels plain.',
  },
  {
    id: 'train-interior-back',
    title: 'Train interior: view through the windows',
    kind: 'layer',
    width: 2560,
    height: 1440,
    transparent: false,
    tileable: false,
    placeholder: 'strip',
    tint: '#26365e',
    alt: '',
    usedIn: 'Train dashboard (parallax, farthest layer)',
    task: 13,
    prompt:
      'The night countryside as seen from inside a moving train window: distant hills, small village lights, a few passing lamp posts, soft motion haze, a glow of dawn-blue at the horizon. ' +
      'Wide, calm and slightly blurred, so it can sit behind a window frame.',
    notes: 'Parallax layer 1 of 3. Full frame, no train parts visible.',
  },
  {
    id: 'train-interior-room',
    title: 'Train interior: compartment frame',
    kind: 'layer',
    width: 2560,
    height: 1440,
    transparent: true,
    tileable: false,
    placeholder: 'interior',
    tint: '#4a2a18',
    alt: 'The inside of a vintage railway carriage with wood panelling and three large windows.',
    usedIn: 'Train dashboard (parallax, middle layer)',
    task: 13,
    prompt:
      'The inside of a vintage Indian railway carriage, seen straight on: dark polished wood panelling, brass fittings, deep red velvet bench seats, three large rectangular window openings that are fully transparent, ' +
      'warm lamp light, a few pine sprigs and fairy lights tucked along the window frames. The window areas must be transparent.',
    notes: 'Parallax layer 2 of 3. The windows are transparent cut-outs showing train-interior-back.',
  },
  {
    id: 'train-interior-front',
    title: 'Train interior: foreground details',
    kind: 'layer',
    width: 2560,
    height: 1440,
    transparent: true,
    tileable: false,
    placeholder: 'interior',
    tint: '#b8925a',
    alt: '',
    usedIn: 'Train dashboard (parallax, nearest layer)',
    task: 13,
    prompt:
      'Foreground details of a railway carriage on a fully transparent background: a brass luggage rack along the top with suitcases and parcels, a hanging brass lamp, swinging luggage tags on strings, ' +
      'a pine garland draped across the top edge. Leave the centre of the frame empty.',
    notes: 'Parallax layer 3 of 3. Objects hug the top and bottom edges; the middle stays clear.',
  },
  {
    id: 'landscape-farmland',
    title: 'Passing landscape: farmland',
    kind: 'tile',
    width: 4096,
    height: 1024,
    transparent: false,
    tileable: true,
    placeholder: 'strip',
    tint: '#1a2645',
    alt: '',
    usedIn: 'Train dashboard, origin travel',
    task: 10,
    prompt:
      'A long horizontal strip of moonlit Indian farmland at night: flat fields, a few palm trees, a distant farmhouse with a warm window, a low line of hills, thin mist. ' +
      'The left and right edges must match exactly so the strip repeats seamlessly.',
    notes: 'Seamless horizontal loop. Test by placing two copies side by side.',
  },
  {
    id: 'landscape-town',
    title: 'Passing landscape: small town',
    kind: 'tile',
    width: 4096,
    height: 1024,
    transparent: false,
    tileable: true,
    placeholder: 'strip',
    tint: '#111a31',
    alt: '',
    usedIn: 'Train dashboard, origin travel',
    task: 10,
    prompt:
      'A long horizontal strip of a small Indian town at night seen from a train: rooftops, a temple spire, a mosque dome, a church with a lit star, shop signs as blurred coloured glows, strings of fairy lights between buildings. ' +
      'The left and right edges must match exactly so the strip repeats seamlessly.',
    notes: 'Seamless horizontal loop.',
  },
  {
    id: 'landscape-hills',
    title: 'Passing landscape: forested hills',
    kind: 'tile',
    width: 4096,
    height: 1024,
    transparent: false,
    tileable: true,
    placeholder: 'strip',
    tint: '#0c1430',
    alt: '',
    usedIn: 'Train dashboard, origin travel',
    task: 10,
    prompt:
      'A long horizontal strip of dark forested hills at night: layered ridgelines fading into mist, a distant river catching moonlight, a lone signal lamp glowing amber. ' +
      'The left and right edges must match exactly so the strip repeats seamlessly.',
    notes: 'Seamless horizontal loop.',
  },
  {
    id: 'origin-hyderabad',
    title: 'Origin: Hyderabad',
    kind: 'backdrop',
    width: 1920,
    height: 1080,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#d9a441',
    alt: 'A grand arched monument with four slender minarets lit up at dusk beside a railway platform.',
    usedIn: 'Puzzle 1 (Hyderabad)',
    task: 9,
    prompt:
      'Hyderabad at blue hour: a grand four-minaret arched monument in warm stone, lit from below in amber, with a quiet railway platform and signal lamps in the foreground, ' +
      'strings of fairy lights between old lamp posts, soft haze. Amber and gold accents.',
    notes: 'Origin colour: Amber. The arch is the origin symbol.',
  },
  {
    id: 'origin-mumbai',
    title: 'Origin: Mumbai',
    kind: 'backdrop',
    width: 1920,
    height: 1080,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#d23a3f',
    alt: 'A rain-slicked suburban railway platform at night with the lit glow of an old cinema in the background.',
    usedIn: 'Puzzle 1 (Mumbai)',
    task: 9,
    prompt:
      'Mumbai suburban railway platform at night just after rain: wet reflective platform, a local train arriving as streaks of warm light, an old cinema marquee glowing red in the background ' +
      'with a film reel shaped lamp, strings of fairy lights under the platform shelter. Red and gold accents.',
    notes: 'Origin colour: Red. The film reel is the origin symbol.',
  },
  {
    id: 'origin-kolkata',
    title: 'Origin: Kolkata',
    kind: 'backdrop',
    width: 1920,
    height: 1080,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#3b82c4',
    alt: 'A large steel bridge over a wide river at night, with lamps reflected in the water.',
    usedIn: 'Puzzle 1 (Kolkata)',
    task: 9,
    prompt:
      'Kolkata at night: a huge steel cantilever bridge over a wide river, a tram crossing in the distance, lamps and fairy lights reflected in the water, a quiet platform with wrought iron pillars in the foreground. ' +
      'Cool blue light with warm gold lamp accents.',
    notes: 'Origin colour: Blue. The bridge is the origin symbol.',
  },
  {
    id: 'origin-jaipur',
    title: 'Origin: Jaipur',
    kind: 'backdrop',
    width: 1920,
    height: 1080,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#2fbf71',
    alt: 'A rose-sandstone railway station with carved lattice windows, lit warmly at night.',
    usedIn: 'Puzzle 1 (Jaipur)',
    task: 9,
    prompt:
      'A rose-pink sandstone railway station in Jaipur at night: carved jali lattice windows glowing warm gold, arched cloisters, a signal gantry with one green lamp lit, pine garlands and fairy lights along the arches. ' +
      'Pink stone against deep navy sky, green accents.',
    notes: 'Origin colour: Green. The lattice is the origin symbol.',
  },
  {
    id: 'origin-goa',
    title: 'Origin: Goa',
    kind: 'backdrop',
    width: 1920,
    height: 1080,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#2bb5b0',
    alt: 'A quiet coastal railway platform at night with palm trees, a lighthouse and a calm turquoise sea.',
    usedIn: 'Puzzle 1 (Goa)',
    task: 9,
    prompt:
      'A quiet Goan coastal railway halt at night: palm trees leaning over a small platform, a whitewashed church and a lighthouse beam on the horizon, calm turquoise sea catching moonlight, ' +
      'fairy lights strung between palms, a lone postbox. Turquoise and gold accents.',
    notes: 'Origin colour: Turquoise. A postcard stamp is the origin symbol (added in code).',
  },
  {
    id: 'junction-station',
    title: 'The Junction (unnamed station)',
    kind: 'backdrop',
    width: 2560,
    height: 1440,
    transparent: false,
    tileable: false,
    placeholder: 'tracks',
    tint: '#8a94a6',
    alt: 'A foggy railway junction where many tracks converge beneath a signal gantry hung with lights.',
    usedIn: 'Puzzle 2',
    task: 11,
    prompt:
      'A foggy railway junction at night: five tracks converging into one beneath a tall signal gantry with red, yellow and green lamps, pine garlands and fairy lights hung along the gantry, ' +
      'a blank station name board, wet rails reflecting light, five distant headlights arriving from different directions.',
    notes: 'Five tracks arrive from five directions. Leave the station board blank.',
  },
  {
    id: 'coach-x7',
    title: 'Coach X-7',
    kind: 'object',
    width: 2000,
    height: 800,
    transparent: true,
    tileable: false,
    placeholder: 'coach',
    tint: '#6e0f1c',
    alt: 'A dark, weathered railway coach with a heavy padlocked door and a faint blue light in its windows.',
    usedIn: 'Train dashboard, Puzzles 3 to 6',
    task: 13,
    prompt:
      'A single dark, weathered railway coach seen from the side: peeling maroon paint with worn brass fittings, a heavy chain and padlock across the door, frost on the glass, ' +
      'a faint cold blue light glowing inside the windows. Isolated on a fully transparent background.',
    notes: 'Leave the side panel plain; the "X-7" stencil is added in code.',
  },
  {
    id: 'package-1225-xmas',
    title: 'Package 1225-XMAS',
    kind: 'object',
    width: 1200,
    height: 900,
    transparent: true,
    tileable: false,
    placeholder: 'parcel',
    tint: '#a3192b',
    alt: 'A brown paper parcel tied with a red ribbon, its wax seal cracked open.',
    usedIn: 'Puzzles 4 and 6, Finale',
    task: 14,
    prompt:
      'A brown paper parcel tied with string and a red satin ribbon, a large red wax seal visibly cracked in half, a blank cream luggage label tucked under the string, ' +
      'a few gold dust sparkles. Isolated on a fully transparent background, soft light from above.',
    notes: 'Keep the label blank; its text is added in code.',
  },
  {
    id: 'ghost-station',
    title: 'The Ghost Station',
    kind: 'backdrop',
    width: 2560,
    height: 1440,
    transparent: false,
    tileable: false,
    placeholder: 'tracks',
    tint: '#4a5a7a',
    alt: 'An abandoned railway platform in fog, with an old sign and a dark coach waiting on a siding.',
    usedIn: 'Puzzle 6, Ghost reveal',
    task: 17,
    prompt:
      'An abandoned railway platform lost in fog at night: cracked paving, a rusted hanging sign with its lettering gone, flickering lamps, overgrown ivy on iron pillars, ' +
      'a lone dark coach waiting on a siding in the distance with a faint blue glow, a single forgotten garland of fairy lights still faintly lit.',
    notes: 'Leave the hanging sign blank; "NO SERVICE SINCE 1997" is added in code.',
  },
  {
    id: 'finale-gtci',
    title: 'Arrival (finale)',
    kind: 'backdrop',
    width: 2560,
    height: 1440,
    transparent: false,
    tileable: false,
    placeholder: 'scene',
    tint: '#ffe7a8',
    alt: 'A grand railway platform glowing with warm lights as a train arrives at night.',
    usedIn: 'Finale',
    task: 21,
    prompt:
      'A grand railway platform at night, every light switched on: the canopy dressed in thousands of warm fairy lights and garlands, gold light spilling across the wet platform, ' +
      'a train arriving with its headlight, a soft glow of anticipation. Warm, dignified and joyful, not cartoonish.',
    notes: 'Warmer and brighter than platform-night; the same composition so the arrival feels earned.',
  },
  {
    id: 'texture-parchment',
    title: 'Texture: ticket parchment',
    kind: 'texture',
    width: 1024,
    height: 1024,
    transparent: false,
    tileable: true,
    placeholder: 'texture',
    tint: '#f3e6c8',
    alt: '',
    usedIn: 'Tickets, reservation slip',
    task: 7,
    prompt:
      'Seamless tileable texture of aged cream railway ticket card: fine paper fibres, faint warm stains, extremely subtle horizontal print lines. Flat even lighting, no creases, no text.',
    notes: 'Must tile on both axes.',
  },
  {
    id: 'texture-envelope',
    title: 'Texture: envelope kraft paper',
    kind: 'texture',
    width: 1024,
    height: 1024,
    transparent: false,
    tileable: true,
    placeholder: 'texture',
    tint: '#b8925a',
    alt: '',
    usedIn: 'Envelope screens',
    task: 7,
    prompt: 'Seamless tileable texture of warm brown kraft paper with visible fibres and a little tonal variation. Flat even lighting, no folds, no text.',
    notes: 'Must tile on both axes.',
  },
  {
    id: 'texture-luggage-tag',
    title: 'Texture: luggage tag card',
    kind: 'texture',
    width: 1024,
    height: 1024,
    transparent: false,
    tileable: true,
    placeholder: 'texture',
    tint: '#d9c49a',
    alt: '',
    usedIn: 'Luggage tags, clue cards',
    task: 8,
    prompt: 'Seamless tileable texture of off-white manila luggage tag card stock, slightly worn, fine fibres, a hint of age. Flat even lighting, no text.',
    notes: 'Must tile on both axes.',
  },
] as const satisfies readonly ArtAssetDefinition[];

export type ArtAssetId = (typeof ART_ASSETS)[number]['id'];

export function artAsset(id: ArtAssetId): ArtAssetDefinition {
  const found = ART_ASSETS.find((asset) => asset.id === id);
  if (!found) throw new Error(`Unknown art asset: ${id}`);
  return found;
}
