import { defineConfig } from 'vitest/config';

/** Tests of the real Firebase client code against the Auth and Firestore emulators: `npm run test:emulator`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['emulator-tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
