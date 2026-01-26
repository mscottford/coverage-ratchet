import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateBootstrapScriptPath } from './validateBootstrapScriptPath.js';

vi.mock(
  'node:fs/promises',
  (await import('~/test/mocks/memfs')).usingMemfsPromises
);

describe('validateBootstrapScriptPath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return undefined when value is undefined (optional field)', async () => {
    expect(await validateBootstrapScriptPath(undefined)).toBe(undefined);
  });

  it('should return undefined when value is empty string (optional field)', async () => {
    expect(await validateBootstrapScriptPath('')).toBe(undefined);
  });

  it('should return error message when file does not exist', async () => {
    expect(await validateBootstrapScriptPath('/non-existent-file.sh')).toBe(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error message when path is a directory', async () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(await validateBootstrapScriptPath('/test-dir')).toBe(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error message when path is a symlink to a directory', async () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(await validateBootstrapScriptPath('/link-to-dir')).toBe(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return undefined for a valid executable file', async () => {
    vol.writeFileSync('/bootstrap.sh', '#!/bin/bash\necho "bootstrap"', {
      mode: 0o755,
    });

    expect(await validateBootstrapScriptPath('/bootstrap.sh')).toBe(undefined);
  });

  it('should return undefined for a symlink to a valid executable file', async () => {
    vol.writeFileSync('/target-script.sh', '#!/bin/bash\necho "bootstrap"', {
      mode: 0o755,
    });
    vol.symlinkSync('/target-script.sh', '/link-to-script');

    expect(await validateBootstrapScriptPath('/link-to-script')).toBe(
      undefined
    );
  });

  it('should handle nested paths to executable files', async () => {
    vol.mkdirSync('/parent/child', { recursive: true });
    vol.writeFileSync(
      '/parent/child/bootstrap.sh',
      '#!/bin/bash\necho "bootstrap"',
      {
        mode: 0o755,
      }
    );

    expect(
      await validateBootstrapScriptPath('/parent/child/bootstrap.sh')
    ).toBe(undefined);
  });

  it('should return error for broken symbolic link', async () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(await validateBootstrapScriptPath('/broken-link')).toBe(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should handle various executable permission combinations', async () => {
    vol.writeFileSync('/user-exec.sh', '#!/bin/bash\necho "test"', {
      mode: 0o700,
    });
    vol.writeFileSync('/group-exec.sh', '#!/bin/bash\necho "test"', {
      mode: 0o070,
    });
    vol.writeFileSync('/other-exec.sh', '#!/bin/bash\necho "test"', {
      mode: 0o007,
    });
    vol.writeFileSync('/all-exec.sh', '#!/bin/bash\necho "test"', {
      mode: 0o777,
    });

    expect(await validateBootstrapScriptPath('/user-exec.sh')).toBe(undefined);
    expect(await validateBootstrapScriptPath('/group-exec.sh')).toBe(undefined);
    expect(await validateBootstrapScriptPath('/other-exec.sh')).toBe(undefined);
    expect(await validateBootstrapScriptPath('/all-exec.sh')).toBe(undefined);
  });
});
