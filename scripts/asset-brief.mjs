#!/usr/bin/env node
/**
 * Writes docs/asset-brief.md from src/art/manifest.ts so the prompts, sizes and file
 * names always match the code. Run with `npm run art:brief`.
 * A test fails when the committed file is out of date.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ART_ASSETS, ART_AVOID, ART_STYLE } from '../src/art/manifest.ts';

const KIND_LABEL = {
  backdrop: 'Full-frame backdrop',
  layer: 'Parallax layer',
  object: 'Isolated object',
  tile: 'Seamless horizontal strip',
  texture: 'Seamless texture',
};

const ratio = (width, height) => {
  const divisor = (a, b) => (b === 0 ? a : divisor(b, a % b));
  const common = divisor(width, height);
  return `${width / common}:${height / common}`;
};

function section(asset) {
  const lines = [
    `### \`${asset.id}\` · ${asset.title}`,
    '',
    `- **Type:** ${KIND_LABEL[asset.kind]}${asset.transparent ? ', transparent background' : ''}${asset.tileable ? ', must tile seamlessly' : ''}`,
    `- **Size:** ${asset.width} × ${asset.height} (${ratio(asset.width, asset.height)})`,
    `- **Files:** \`assets/art/${asset.id}.webp\` and \`.avif\` (see "Preparing the files")`,
    `- **Used in:** ${asset.usedIn} (task ${asset.task})`,
    `- **Alt text:** ${asset.alt === '' ? '_decorative, hidden from screen readers_' : asset.alt}`,
    '',
    '**Prompt**',
    '',
    `> ${ART_STYLE} ${asset.prompt} ${ART_AVOID}`,
  ];
  if (asset.notes) lines.push('', `**Notes:** ${asset.notes}`);
  return lines.join('\n');
}

export function renderAssetBrief(assets = ART_ASSETS, style = ART_STYLE, avoid = ART_AVOID) {
  const index = assets
    .map((asset) => `| \`${asset.id}\` | ${asset.title} | ${asset.width} × ${asset.height} | ${asset.transparent ? 'yes' : 'no'} | ${asset.tileable ? 'yes' : 'no'} | ${asset.task} |`)
    .join('\n');

  return `<!-- Generated from src/art/manifest.ts by \`npm run art:brief\`. Edit the manifest, not this file. -->

# Art brief

The game ships with coded placeholders. This brief lists every image to generate (or commission). Each one drops in without code changes.

## How it works

1. Generate an image from its prompt below (any image tool, or a designer). Ask for the size listed.
2. Save the raw file as \`assets/art/source/<id>.png\` (or \`.jpg\`/\`.webp\`). The \`source\` folder is not committed.
3. Run \`npm run art:optimize\`. It writes \`assets/art/<id>.avif\`, \`<id>.webp\` and smaller \`<id>@1280w\` style copies for phones and laptops.
4. Reload the app. The placeholder is replaced; layouts do not move because every placeholder has the same aspect ratio.

Check what is missing at any time with \`npm run art:status\`.

## Rules for every image

- **Style:** ${style}
- **Avoid:** ${avoid}
- **Lettering is added in code.** Leave signs, labels and tags blank so text stays crisp, translatable and correct.
- **Keep text areas calm.** Where an image sits behind a headline, keep that area darker and low in detail.
- **Palette:** midnight navy \`#0a0f1f\`, railway red \`#a3192b\`, Christmas gold \`#d9a441\`, signal green \`#2fbf71\`, parchment \`#f3e6c8\`.
- **One look:** generate related images in the same session or with the same style reference so the platform, junction and finale feel like one world.
- **No real people.** Silhouettes at most. No real buildings or logos beyond the generic landmarks described.

## Preparing the files

- Run \`npm run art:optimize\` rather than exporting by hand. It keeps AVIF (smallest) and WebP (widest support) at 640, 1280, 1920 and 2560 pixel widths where the source is large enough.
- Aim for each image under about 400 KB at 1920 wide. Transparent images keep their transparency.
- Seamless strips and textures: place two copies edge to edge to check the join before saving.

## Index

| Id | Title | Size | Transparent | Seamless | Task |
|---|---|---|---|---|---|
${index}

## Assets

${assets.map(section).join('\n\n')}

## Drawn in code (no image needed)

Signal lamps, tickets and punch holes, stamps, split-flap boards, the railway clock, coach diagrams, fairy lights, route lines and icons, and the India network map are all coded in the app.

The network map deliberately draws no national border: it shows only the cities and routes the game needs.
`;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const target = fileURLToPath(new URL('../docs/asset-brief.md', import.meta.url));
  writeFileSync(target, renderAssetBrief());
  console.log(`wrote docs/asset-brief.md (${ART_ASSETS.length} assets)`);
}
