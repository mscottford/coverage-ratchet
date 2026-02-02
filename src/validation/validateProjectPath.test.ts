import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateProjectPath } from './validateProjectPath';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateProjectPath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return error when value is undefined', () => {
    expect(validateProjectPath(undefined)).toBeError('Please enter a path.');
  });

  it('should return error when value is empty string', () => {
    expect(validateProjectPath('')).toBeError('Please enter a path.');
  });

  it('should return error when path does not exist', () => {
    expect(validateProjectPath('/non-existent-path')).toBeError(
      "That path doesn't exist. Please provide one that does."
    );
  });

  it('should return error when path is a file', () => {
    vol.writeFileSync('/test-file.txt', 'content');

    expect(validateProjectPath('/test-file.txt')).toBeError(
      "That path isn't a directory or a symlink to a directory. Please provide a path that is."
    );
  });

  it('should return error when path is a symlink to a file', () => {
    vol.writeFileSync('/target-file.txt', 'content');
    vol.symlinkSync('/target-file.txt', '/link-to-file');

    expect(validateProjectPath('/link-to-file')).toBeError(
      "That path isn't a directory or a symlink to a directory. Please provide a path that is."
    );
  });

  it('should return error when directory is not readable and writable', () => {
    vol.mkdirSync('/read-only-dir', { recursive: true, mode: 0o444 });

    expect(validateProjectPath('/read-only-dir')).toBeError(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  });

  it('should return error when directory has no permissions', () => {
    vol.mkdirSync('/no-perms-dir', { recursive: true, mode: 0o000 });

    expect(validateProjectPath('/no-perms-dir')).toBeError(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  });

  it('should return error when directory is write-only', () => {
    vol.mkdirSync('/write-only-dir', { recursive: true, mode: 0o222 });

    expect(validateProjectPath('/write-only-dir')).toBeError(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  });

  it('should return valid for a valid readable and writable directory', () => {
    vol.mkdirSync('/valid-dir', { recursive: true, mode: 0o777 });

    expect(validateProjectPath('/valid-dir')).toBeValid();
  });

  it('should return valid for a symlink to a readable and writable directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true, mode: 0o777 });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateProjectPath('/link-to-dir')).toBeValid();
  });

  it('should handle nested directories', () => {
    vol.mkdirSync('/parent/child/grandchild', { recursive: true, mode: 0o777 });

    expect(validateProjectPath('/parent')).toBeValid();
    expect(validateProjectPath('/parent/child')).toBeValid();
    expect(validateProjectPath('/parent/child/grandchild')).toBeValid();
  });

  it('should handle symbolic links in nested paths', () => {
    vol.mkdirSync('/real/path/dir', { recursive: true, mode: 0o777 });
    vol.symlinkSync('/real', '/link');

    expect(validateProjectPath('/link/path/dir')).toBeValid();
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateProjectPath('/broken-link')).toBeError(
      "That path doesn't exist. Please provide one that does."
    );
  });

  it('should return valid for current directory (root in memfs)', () => {
    // In memfs, '/' is the root and always exists with full permissions
    expect(validateProjectPath('/')).toBeValid();
  });
});
