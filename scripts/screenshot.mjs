#!/usr/bin/env node
/**
 * Local visual check: screenshots a dev-server route with the installed Edge/Chrome.
 * Usage: node scripts/screenshot.mjs [route] [name] [waitMs] [width] [height]
 * Example: node scripts/screenshot.mjs "/" landing 3000
 * Output: testing materials/screenshots/<name>.png (gitignored)
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [route = '/', name = 'page', wait = '3000', width = '1440', height = '900'] = process.argv.slice(2);
const base = process.env.SCREENSHOT_BASE ?? 'http://localhost:5173/#';

mkdirSync('testing materials/screenshots', { recursive: true });

async function launch() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // try the next installed browser
    }
  }
  return chromium.launch();
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
await page.goto(`${base}${route}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(Number(wait));
const file = `testing materials/screenshots/${name}.png`;
await page.screenshot({ path: file });
await browser.close();
console.log(`saved ${file}`);
if (errors.length) console.log(`page errors:\n${errors.join('\n')}`);
