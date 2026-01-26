import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateProjectPath } from './validateProjectPath.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateProjectPath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return error message when value is undefined', () => {
    expect(validateProjectPath(undefined)).toBe('Please enter a path.');
  });

  it('should return error message when value is empty string', () => {
    expect(validateProjectPath('')).toBe('Please enter a path.');
  });

  it('should return error message when path does not exist', () => {
    expect(validateProjectPath('/non-existent-path')).toBe(
      "That path doesn't exist. Please provide one that does."
    );
  });

  it('should return error message when path is a file', () => {
    vol.writeFileSync('/test-file.txt', 'content');

    expect(validateProjectPath('/test-file.txt')).toBe(
      "That path isn't a directory or a symlink to a directory. Please provide a path that is."
    );
  });

  it('should return error message when path is a symlink to a file', () => {
    vol.writeFileSync('/target-file.txt', 'content');
    vol.symlinkSync('/target-file.txt', '/link-to-file');

    expect(validateProjectPath('/link-to-file')).toBe(
      "That path isn't a directory or a symlink to a directory. Please provide a path that is."
    );
  });

  it('should return error message when directory is not readable and writable', () => {
    vol.mkdirSync('/read-only-dir', { recursive: true, mode: 0o444 });

    expect(validateProjectPath('/read-only-dir')).toBe(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  });

  it('should return error message when directory has no permissions', () => {
    vol.mkdirSync('/no-perms-dir', { recursive: true, mode: 0o000 });

    expect(validateProjectPath('/no-perms-dir')).toBe(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  });

  it('should return error message when directory is write-only', () => {
    vol.mkdirSync('/write-only-dir', { recursive: true, mode: 0o222 });

    expect(validateProjectPath('/write-only-dir')).toBe(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  });

  it('should return undefined for a valid readable and writable directory', () => {
    vol.mkdirSync('/valid-dir', { recursive: true, mode: 0o777 });

    expect(validateProjectPath('/valid-dir')).toBe(undefined);
  });

  it('should return undefined for a symlink to a readable and writable directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true, mode: 0o777 });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateProjectPath('/link-to-dir')).toBe(undefined);
  });

  it('should handle nested directories', () => {
    vol.mkdirSync('/parent/child/grandchild', { recursive: true, mode: 0o777 });

    expect(validateProjectPath('/parent')).toBe(undefined);
    expect(validateProjectPath('/parent/child')).toBe(undefined);
    expect(validateProjectPath('/parent/child/grandchild')).toBe(undefined);
  });

  it('should handle symbolic links in nested paths', () => {
    vol.mkdirSync('/real/path/dir', { recursive: true, mode: 0o777 });
    vol.symlinkSync('/real', '/link');

    expect(validateProjectPath('/link/path/dir')).toBe(undefined);
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateProjectPath('/broken-link')).toBe(
      "That path doesn't exist. Please provide one that does."
    );
  });
});
