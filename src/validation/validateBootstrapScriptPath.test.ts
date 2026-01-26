import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateBootstrapScriptPath } from './validateBootstrapScriptPath.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateBootstrapScriptPath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return valid when value is undefined (optional field)', () => {
    expect(validateBootstrapScriptPath(undefined)).toBeValid();
  });

  it('should return valid when value is empty string (optional field)', () => {
    expect(validateBootstrapScriptPath('')).toBeValid();
  });

  it('should return error when file does not exist', () => {
    expect(validateBootstrapScriptPath('/non-existent-file.sh')).toBeError(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error when path is a directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(validateBootstrapScriptPath('/test-dir')).toBeError(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error when path is a symlink to a directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateBootstrapScriptPath('/link-to-dir')).toBeError(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return valid for a valid executable file', () => {
    vol.writeFileSync('/bootstrap.sh', '#!/bin/bash\necho "bootstrap"', {
      mode: 0o755,
    });

    expect(validateBootstrapScriptPath('/bootstrap.sh')).toBeValid();
  });

  it('should return valid for a symlink to a valid executable file', () => {
    vol.writeFileSync('/target-script.sh', '#!/bin/bash\necho "bootstrap"', {
      mode: 0o755,
    });
    vol.symlinkSync('/target-script.sh', '/link-to-script');

    expect(validateBootstrapScriptPath('/link-to-script')).toBeValid();
  });

  it('should handle nested paths to executable files', () => {
    vol.mkdirSync('/parent/child', { recursive: true });
    vol.writeFileSync(
      '/parent/child/bootstrap.sh',
      '#!/bin/bash\necho "bootstrap"',
      {
        mode: 0o755,
      }
    );

    expect(
      validateBootstrapScriptPath('/parent/child/bootstrap.sh')
    ).toBeValid();
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateBootstrapScriptPath('/broken-link')).toBeError(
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

    expect(validateBootstrapScriptPath('/user-exec.sh')).toBeValid();
    expect(validateBootstrapScriptPath('/group-exec.sh')).toBeValid();
    expect(validateBootstrapScriptPath('/other-exec.sh')).toBeValid();
    expect(validateBootstrapScriptPath('/all-exec.sh')).toBeValid();
  });
});
