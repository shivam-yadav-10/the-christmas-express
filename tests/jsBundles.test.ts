// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { staticChunks } from '../scripts/check-js-bundles.mjs';

describe('Startup JavaScript graph', () => {
  it('counts shared static dependencies once and excludes lazy dependencies', () => {
    const manifest = {
      'index.html': { imports: ['react', 'shell'], dynamicImports: ['puzzle'] },
      react: {},
      shell: { imports: ['react'] },
      puzzle: { imports: ['three'] },
      three: {},
    };
    expect([...staticChunks(manifest)]).toEqual(['index.html', 'react', 'shell']);
  });

  it('handles dependency cycles', () => {
    expect([...staticChunks({ 'index.html': { imports: ['shared'] }, shared: { imports: ['index.html'] } })]).toEqual(['index.html', 'shared']);
  });

  it('fails explicitly when a build dependency is missing', () => {
    expect(() => staticChunks({ 'index.html': { imports: ['missing'] } })).toThrow('Missing build manifest entry: missing');
  });
});
