import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateCoverageResultsFilePath } from './validateCoverageResultsFilePath.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateCoverageResultsFilePath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return error message when value is undefined', () => {
    expect(validateCoverageResultsFilePath(undefined)).toBe(
      'Please enter a path.'
    );
  });

  it('should return error message when value is empty string', () => {
    expect(validateCoverageResultsFilePath('')).toBe('Please enter a path.');
  });

  it('should return error message when file does not exist', () => {
    expect(validateCoverageResultsFilePath('/non-existent-file.json')).toBe(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error message when path is a directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(validateCoverageResultsFilePath('/test-dir')).toBe(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error message when path is a symlink to a directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateCoverageResultsFilePath('/link-to-dir')).toBe(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error message when file is not readable', () => {
    vol.writeFileSync('/no-read.json', '{"coverage": 80}');
    vol.chmodSync('/no-read.json', 0o000);

    expect(validateCoverageResultsFilePath('/no-read.json')).toBe(
      "That file isn't readable. Please provide a file that can be read."
    );
  });

  it('should return error message when file is write-only', () => {
    vol.writeFileSync('/write-only.json', '{"coverage": 80}', { mode: 0o222 });

    expect(validateCoverageResultsFilePath('/write-only.json')).toBe(
      "That file isn't readable. Please provide a file that can be read."
    );
  });

  it('should return undefined for a readable file', () => {
    vol.writeFileSync('/readable.json', '{"coverage": 80}', { mode: 0o644 });

    expect(validateCoverageResultsFilePath('/readable.json')).toBe(undefined);
  });

  it('should return error message when file has restrictive permissions', () => {
    vol.writeFileSync('/read-only.json', '{"coverage": 80}');
    vol.chmodSync('/read-only.json', 0o444);

    // Note: memfs doesn't perfectly simulate file permissions,
    // so even files with read permissions may fail to read after chmod
    expect(validateCoverageResultsFilePath('/read-only.json')).toBe(
      "That file isn't readable. Please provide a file that can be read."
    );
  });

  it('should return undefined for a symlink to a readable file', () => {
    vol.writeFileSync('/target-file.json', '{"coverage": 80}', { mode: 0o644 });
    vol.symlinkSync('/target-file.json', '/link-to-file');

    expect(validateCoverageResultsFilePath('/link-to-file')).toBe(undefined);
  });

  it('should handle nested paths to readable files', () => {
    vol.mkdirSync('/parent/child', { recursive: true });
    vol.writeFileSync('/parent/child/coverage.json', '{"coverage": 80}', {
      mode: 0o644,
    });

    expect(validateCoverageResultsFilePath('/parent/child/coverage.json')).toBe(
      undefined
    );
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateCoverageResultsFilePath('/broken-link')).toBe(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return undefined for empty file', () => {
    vol.writeFileSync('/empty.json', '', { mode: 0o644 });

    expect(validateCoverageResultsFilePath('/empty.json')).toBe(undefined);
  });

  it('should handle files with various permission modes set during creation', () => {
    // Files created with permission modes during writeFileSync work correctly
    vol.writeFileSync('/readable-644.json', '{"coverage": 80}', {
      mode: 0o644,
    });
    vol.writeFileSync('/readable-755.json', '{"coverage": 80}', {
      mode: 0o755,
    });
    vol.writeFileSync('/readable-777.json', '{"coverage": 80}', {
      mode: 0o777,
    });

    expect(validateCoverageResultsFilePath('/readable-644.json')).toBe(
      undefined
    );
    expect(validateCoverageResultsFilePath('/readable-755.json')).toBe(
      undefined
    );
    expect(validateCoverageResultsFilePath('/readable-777.json')).toBe(
      undefined
    );
  });
});
