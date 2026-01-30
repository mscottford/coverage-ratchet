import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    alias: {
      '~/': new URL('./src/', import.meta.url).pathname,
    },
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/**',
        'dist/**',
        '**/*.test.ts',
        '**/*.config.ts',
        '**/*.workspace.ts',
        '**/types/**',
        '**/test/**',
      ],
    },
  },
});
