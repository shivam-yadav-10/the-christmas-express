// @vitest-environment node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const gitignore = readFileSync(resolve(root, '.gitignore'), 'utf8').split(/\r?\n/).map((line) => line.trim());

const SKIP = new Set(['node_modules', 'dist', '.git', '.screenshots', 'coverage']);

function files(directory: string, found: string[] = []): string[] {
  for (const entry of readdirSync(directory)) {
    if (SKIP.has(entry)) continue;
    const path = join(directory, entry);
    if (path === join(root, 'testing materials', 'screenshots')) continue;
    if (statSync(path).isDirectory()) files(path, found);
    else found.push(path);
  }
  return found;
}

describe('keeping private things private', () => {
  it('lists the answer key, local environment files and key files in .gitignore', () => {
    expect(gitignore).toContain('ANSWER-KEY.md');
    expect(gitignore).toContain('.env');
    expect(gitignore).toContain('.env.*');
    expect(gitignore).toContain('!.env.example');
    expect(gitignore).toContain('*.admin-sdk.json');
    expect(gitignore).toContain('private/');
    // Keep local masters private; the imported web-ready videos remain committable.
    expect(gitignore).toContain('assets/art/source/*.png');
    expect(gitignore).toContain('assets/art/source/*.mp4');
    expect(gitignore).not.toContain('assets/video/');
    expect(gitignore).not.toContain('assets/art/source/');
  });

  it('keeps the answer key out of the files the website serves', () => {
    expect(existsSync(resolve(root, 'public', 'ANSWER-KEY.md'))).toBe(false);
    expect(files(resolve(root, 'public')).filter((path) => /answer/i.test(path))).toEqual([]);
  });

  it('has no service account key inside the repository', () => {
    const risky = files(root).filter((path) => /\.json$/i.test(path) && !/package(-lock)?\.json$|tsconfig|firebase\.json|\.firebaserc/.test(path));
    const keys = risky.filter((path) => {
      const text = readFileSync(path, 'utf8');
      return text.includes('"private_key"') || text.includes('"type": "service_account"');
    });
    expect(keys).toEqual([]);
  });

  it('does not put a real Firebase web config in a file that is committed', () => {
    const example = readFileSync(resolve(root, '.env.example'), 'utf8');
    expect(example).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
  });
});
