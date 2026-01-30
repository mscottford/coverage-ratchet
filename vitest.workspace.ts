import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    extends: './vitest.config.ts',
    test: {
      name: 'unit',
      environment: 'node',
      pool: 'vmThreads',
      include: ['src/**/*.test.ts', 'src/**/*.test.mts'],
      setupFiles: ['./src/test/setup.ts'],
    },
  },
]);
