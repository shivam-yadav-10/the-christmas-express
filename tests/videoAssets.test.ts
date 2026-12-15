import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const directory = join(process.cwd(), 'assets', 'video');
const manifest: Record<string, { bytes: number; sourceBytes: number }> = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));

describe('Deployable video assets', () => {
  it('passes fast-start, import coverage and payload budget checks without video masters', () => {
    const output = execFileSync(process.execPath, ['scripts/check-videos.mjs'], { encoding: 'utf8', timeout: 30_000 });
    expect(output).toContain(`${Object.keys(manifest).length} fast-start videos`);
  });

  it('reduces the complete video library by at least 80 percent', () => {
    const totals = Object.values(manifest).reduce((sum, item) => ({ source: sum.source + item.sourceBytes, output: sum.output + item.bytes }), { source: 0, output: 0 });
    expect(totals.source).toBeGreaterThan(0);
    expect(totals.output / totals.source).toBeLessThan(0.2);
  });

  it.each(Object.keys(manifest))('%s uses H.264 and contains no audio track', name => {
    const video = readFileSync(join(directory, name));
    expect(video.includes(Buffer.from('avc1'))).toBe(true);
    expect(video.includes(Buffer.from('avcC'))).toBe(true);
    expect(video.includes(Buffer.from('soun'))).toBe(false);
  });
});
