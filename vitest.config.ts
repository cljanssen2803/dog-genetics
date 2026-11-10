/**
 * TEST SETUP
 *
 * The tests run against the engine and game layers directly, with no browser
 * and no React — those layers are deliberately plain TypeScript, so they can
 * be checked quickly and exactly.
 *
 *   npm test          run everything once
 *   npm run test:watch  re-run as files change
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Node, not a browser: nothing under test touches the DOM.
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Genetics tests roll thousands of puppies; give them room.
    testTimeout: 30_000,
  },
});
