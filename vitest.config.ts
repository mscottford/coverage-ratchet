import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    alias: {
      '~/': '/src/',
    },
    projects: [
      {
        extends: true,
        test: {
          name: { label: 'unit', color: 'green' },
          environment: 'node',
          include: ['src/**/*.test.ts', 'src/**/*.test.mts'],
        },
      },
    ],
  },
});
