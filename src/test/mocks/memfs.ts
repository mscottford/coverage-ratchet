import { vi } from 'vitest';

// Based on https://kschaul.com/til/2024/06/26/mock-fs-with-vitest-and-memfs/
export const usingMemfs = async () => {
  const memfs = await vi.importActual('memfs');

  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const fs = {
    __mocked: true,
    // @ts-expect-error TS2698
    ...memfs.fs,
  };

  // Support both `import fs from "fs"` and "import { readFileSync } from "fs"`
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  return {
    __mocked: true,
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    default: fs,

    ...fs,
  };
};
