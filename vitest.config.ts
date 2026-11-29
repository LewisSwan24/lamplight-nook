import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['tests/temp-root.ts'],
    setupFiles: ['tests/yield.ts'],
    // The whole suite runs in parallel; on a busy machine a test that takes well under a second alone can pass 5 s.
    testTimeout: 20_000,
  },
});
