import { mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { ART_ASSETS } from '../src/art/manifest.ts';

sharp.cache(false);
const dir = 'assets/art/source';
mkdirSync('testing materials/screenshots/preview', { recursive: true });
const rows = [];
for (const asset of ART_ASSETS) {
  const file = readdirSync(dir).find((name) => name.startsWith(`${asset.id}.`));
  if (!file) {
    rows.push(`${asset.id}: MISSING`);
    continue;
  }
  const meta = await sharp(join(dir, file)).metadata();
  const ratio = (meta.width / meta.height).toFixed(3);
  const want = (asset.width / asset.height).toFixed(3);
  // Sample the four corners to see whether the background is flat or has real alpha.
  const { data, info } = await sharp(join(dir, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => Array.from(data.slice((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)).join(',');
  const corners = [px(2, 2), px(info.width - 3, 2), px(2, info.height - 3), px(info.width - 3, info.height - 3)];
  rows.push(`${asset.id.padEnd(22)} ${meta.width}x${meta.height} ratio ${ratio} (want ${want}) alpha:${meta.hasAlpha} transparent-wanted:${asset.transparent} corners rgba ${corners.join(' | ')}`);
}
console.log(rows.join('\n'));

// A contact sheet: 4 columns of 400x225 thumbnails on a checkerboard so transparency shows.
const cell = { w: 400, h: 225 };
const cols = 4;
const items = [];
let index = 0;
for (const asset of ART_ASSETS) {
  const file = readdirSync(dir).find((name) => name.startsWith(`${asset.id}.`));
  if (!file) continue;
  const thumb = await sharp(join(dir, file)).resize(cell.w, cell.h, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cell.w}" height="22"><rect width="${cell.w}" height="22" fill="#000" opacity="0.7"/><text x="6" y="16" font-size="13" fill="#ffe7a8" font-family="monospace">${asset.id}</text></svg>`);
  const x = (index % cols) * cell.w;
  const y = Math.floor(index / cols) * cell.h;
  items.push({ input: thumb, left: x, top: y }, { input: label, left: x, top: y });
  index += 1;
}
const rowsCount = Math.ceil(index / cols);
const checker = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${cell.w * cols}" height="${cell.h * rowsCount}"><defs><pattern id="c" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#2a2f3d"/><rect width="10" height="10" fill="#3b4254"/><rect x="10" y="10" width="10" height="10" fill="#3b4254"/></pattern></defs><rect width="100%" height="100%" fill="url(#c)"/></svg>`,
);
await sharp(checker).composite(items).png().toFile('testing materials/screenshots/preview/contact-sheet.png');
console.log('contact sheet written');
