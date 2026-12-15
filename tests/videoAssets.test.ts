import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const directory = join(process.cwd(), 'assets', 'video');
const manifest: Record<string, { bytes: number; sourceBytes: number }> = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));

describe('Deployable video assets', () => {
  it('encodes native resolution up to 4K without upscaling and retains fast-start playback', () => {
    const output = execFileSync(process.execPath, ['--input-type=module', '-e', `
      import { encodingArguments, VIDEO_ENCODING_VERSION } from './scripts/optimize-videos.mjs';
      console.log(JSON.stringify({
        version: VIDEO_ENCODING_VERSION,
        trailer: encodingArguments('source.mp4', 'target.mp4', false),
        background: encodingArguments('source.mp4', 'target.mp4', true),
      }));
    `], { encoding: 'utf8', timeout: 30_000 });
    const settings: { version: number; trailer: string[]; background: string[] } = JSON.parse(output);
    expect(settings.version).toBe(2);
    for (const args of [settings.trailer, settings.background]) {
      expect(args[args.indexOf('-vf') + 1]).toContain("min(3840,iw)");
      expect(args[args.indexOf('-vf') + 1]).toContain("min(2160,ih)");
      expect(args[args.indexOf('-movflags') + 1]).toBe('+faststart');
      expect(args[args.indexOf('-pix_fmt') + 1]).toBe('yuv420p');
      expect(args).toContain('-an');
    }
    expect(settings.trailer[settings.trailer.indexOf('-crf') + 1]).toBe('20');
    expect(settings.background[settings.background.indexOf('-crf') + 1]).toBe('22');
  });

  it('passes fast-start, import coverage and payload budget checks without video masters', () => {
    const output = execFileSync(process.execPath, ['scripts/check-videos.mjs'], { encoding: 'utf8', timeout: 30_000 });
    expect(output).toContain(`${Object.keys(manifest).length} fast-start videos`);
  });

  it('keeps the native-resolution video library smaller than the masters', () => {
    const totals = Object.values(manifest).reduce((sum, item) => ({ source: sum.source + item.sourceBytes, output: sum.output + item.bytes }), { source: 0, output: 0 });
    expect(totals.source).toBeGreaterThan(0);
    expect(totals.output).toBeLessThan(totals.source);
  });

  it.each(Object.keys(manifest))('%s uses H.264 and contains no audio track', name => {
    const video = readFileSync(join(directory, name));
    expect(video.includes(Buffer.from('avc1'))).toBe(true);
    expect(video.includes(Buffer.from('avcC'))).toBe(true);
    expect(video.includes(Buffer.from('soun'))).toBe(false);
  });
});
