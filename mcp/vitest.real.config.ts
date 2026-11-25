import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/real/**/*.real.test.ts'],
    setupFiles: ['tests/real/setup.ts'],
    testTimeout: 300_000,
    hookTimeout: 300_000,
  },
});
