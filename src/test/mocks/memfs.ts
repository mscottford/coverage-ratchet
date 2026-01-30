import { vi } from 'vitest';

// Based on https://kschaul.com/til/2024/06/26/mock-fs-with-vitest-and-memfs/
export const usingMemfs = async (): Promise<Record<string, unknown>> => {
  const memfs = await vi.importActual<typeof import('memfs')>('memfs');

  const fs = {
    ...memfs.fs,
    __mocked: true,
  };

  // Support both `import fs from "fs"` and "import { readFileSync } from "fs"`
  return {
    ...fs,
    default: fs,
  };
};

// For mocking node:fs/promises
export const usingMemfsPromises = async (): Promise<
  Record<string, unknown>
> => {
  const memfs = await vi.importActual<typeof import('memfs')>('memfs');

  const promises = {
    ...memfs.fs.promises,
    __mocked: true,
  };

  // Support both `import fs from "fs/promises"` and "import { stat } from "fs/promises"`
  return {
    ...promises,
    default: promises,
  };
};
