import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateTestScriptPath } from './validateTestScriptPath.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateTestScriptPath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return error message when value is undefined', () => {
    expect(validateTestScriptPath(undefined)).toBe('Please enter a path.');
  });

  it('should return error message when value is empty string', () => {
    expect(validateTestScriptPath('')).toBe('Please enter a path.');
  });

  it('should return error message when file does not exist', () => {
    expect(validateTestScriptPath('/non-existent-file.sh')).toBe(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error message when path is a directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(validateTestScriptPath('/test-dir')).toBe(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error message when path is a symlink to a directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateTestScriptPath('/link-to-dir')).toBe(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return undefined for a valid file', () => {
    vol.writeFileSync('/executable.sh', '#!/bin/bash\necho "test"', {
      mode: 0o755,
    });

    expect(validateTestScriptPath('/executable.sh')).toBe(undefined);
  });

  it('should return undefined for a symlink to a valid file', () => {
    vol.writeFileSync('/target-script.sh', '#!/bin/bash\necho "test"', {
      mode: 0o755,
    });
    vol.symlinkSync('/target-script.sh', '/link-to-script');

    expect(validateTestScriptPath('/link-to-script')).toBe(undefined);
  });

  it('should handle nested paths to executable files', () => {
    vol.mkdirSync('/parent/child', { recursive: true });
    vol.writeFileSync('/parent/child/script.sh', '#!/bin/bash\necho "test"', {
      mode: 0o755,
    });

    expect(validateTestScriptPath('/parent/child/script.sh')).toBe(undefined);
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateTestScriptPath('/broken-link')).toBe(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should handle various executable permission combinations', () => {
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

    expect(validateTestScriptPath('/user-exec.sh')).toBe(undefined);
    expect(validateTestScriptPath('/group-exec.sh')).toBe(undefined);
    expect(validateTestScriptPath('/other-exec.sh')).toBe(undefined);
    expect(validateTestScriptPath('/all-exec.sh')).toBe(undefined);
  });
});
