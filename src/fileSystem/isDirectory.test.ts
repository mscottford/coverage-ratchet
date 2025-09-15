import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isDirectory } from './isDirectory.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('isDirectory', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return true for a regular directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(isDirectory('/test-dir')).toBe(true);
  });

  it('should return true for a symbolic link to a directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(isDirectory('/link-to-dir')).toBe(true);
  });

  it('should return false for a regular file', () => {
    vol.writeFileSync('/test-file.txt', 'content');

    expect(isDirectory('/test-file.txt')).toBe(false);
  });

  it('should return false for a symbolic link to a file', () => {
    vol.writeFileSync('/target-file.txt', 'content');
    vol.symlinkSync('/target-file.txt', '/link-to-file');

    expect(isDirectory('/link-to-file')).toBe(false);
  });

  it('should return false for a non-existent path', () => {
    expect(isDirectory('/non-existent')).toBe(false);
  });

  it('should return false for a broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(isDirectory('/broken-link')).toBe(false);
  });

  it('should handle nested directories', () => {
    vol.mkdirSync('/parent/child/grandchild', { recursive: true });

    expect(isDirectory('/parent')).toBe(true);
    expect(isDirectory('/parent/child')).toBe(true);
    expect(isDirectory('/parent/child/grandchild')).toBe(true);
  });

  it('should handle symbolic links in nested paths', () => {
    vol.mkdirSync('/real/path/dir', { recursive: true });
    vol.symlinkSync('/real', '/link');

    expect(isDirectory('/link/path/dir')).toBe(true);
  });
});
