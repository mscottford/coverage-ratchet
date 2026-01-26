import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isReadableWritableDirectory } from './isReadableWritableDirectory.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('isReadableWritableDirectory', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return true for a readable and writable directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true, mode: 0o777 });

    expect(isReadableWritableDirectory('/test-dir')).toBe(true);
  });

  it('should return true for a symbolic link to a readable and writable directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true, mode: 0o777 });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(isReadableWritableDirectory('/link-to-dir')).toBe(true);
  });

  it('should return false for a regular file', () => {
    vol.writeFileSync('/test-file.txt', 'content');

    expect(isReadableWritableDirectory('/test-file.txt')).toBe(false);
  });

  it('should return false for a symbolic link to a file', () => {
    vol.writeFileSync('/target-file.txt', 'content');
    vol.symlinkSync('/target-file.txt', '/link-to-file');

    expect(isReadableWritableDirectory('/link-to-file')).toBe(false);
  });

  it('should return false for a non-existent path', () => {
    expect(isReadableWritableDirectory('/non-existent')).toBe(false);
  });

  it('should return false for a broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(isReadableWritableDirectory('/broken-link')).toBe(false);
  });

  it('should return false for a read-only directory', () => {
    vol.mkdirSync('/read-only-dir', { recursive: true, mode: 0o444 });

    expect(isReadableWritableDirectory('/read-only-dir')).toBe(false);
  });

  it('should return false for a write-only directory', () => {
    vol.mkdirSync('/write-only-dir', { recursive: true, mode: 0o222 });

    expect(isReadableWritableDirectory('/write-only-dir')).toBe(false);
  });

  it('should return false for a directory with no permissions', () => {
    vol.mkdirSync('/no-perms-dir', { recursive: true, mode: 0o000 });

    expect(isReadableWritableDirectory('/no-perms-dir')).toBe(false);
  });

  it('should handle nested directories with proper permissions', () => {
    vol.mkdirSync('/parent/child/grandchild', { recursive: true, mode: 0o777 });

    expect(isReadableWritableDirectory('/parent')).toBe(true);
    expect(isReadableWritableDirectory('/parent/child')).toBe(true);
    expect(isReadableWritableDirectory('/parent/child/grandchild')).toBe(true);
  });

  it('should handle symbolic links in nested paths', () => {
    vol.mkdirSync('/real/path/dir', { recursive: true, mode: 0o777 });
    vol.symlinkSync('/real', '/link');

    expect(isReadableWritableDirectory('/link/path/dir')).toBe(true);
  });

  it('should return false for a directory with only execute permission', () => {
    vol.mkdirSync('/exec-only-dir', { recursive: true, mode: 0o111 });

    expect(isReadableWritableDirectory('/exec-only-dir')).toBe(false);
  });
});
