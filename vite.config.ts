/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    // GitHub Pages project sites need a sub-path (for example /the-christmas-express/).
    // The deploy workflow sets VITE_BASE; local dev serves from the root.
    base: env.VITE_BASE || '/',
    build: { manifest: true },
    server: { port: 5173, strictPort: false },
    test: {
      // Bound cold route transformations and jsdom startup on shared machines and CI.
      maxWorkers: 2,
      environment: 'jsdom',
      globals: false,
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
      css: { include: [/[/\\](?:journey|live-puzzle)\.css/, /fontsource-variable[/\\].*[/\\]index\.css/] },
    },
  };
});
