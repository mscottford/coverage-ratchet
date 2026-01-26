import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateCoverageResultsFilePath } from './validateCoverageResultsFilePath.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateCoverageResultsFilePath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return error when value is undefined', () => {
    expect(validateCoverageResultsFilePath(undefined)).toBeError(
      'Please enter a path.'
    );
  });

  it('should return error when value is empty string', () => {
    expect(validateCoverageResultsFilePath('')).toBeError(
      'Please enter a path.'
    );
  });

  it('should return error when file does not exist', () => {
    expect(
      validateCoverageResultsFilePath('/non-existent-file.json')
    ).toBeError(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error when path is a directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(validateCoverageResultsFilePath('/test-dir')).toBeError(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error when path is a symlink to a directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateCoverageResultsFilePath('/link-to-dir')).toBeError(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return valid for a readable file', () => {
    vol.writeFileSync('/readable.json', '{"coverage": 80}', { mode: 0o644 });

    expect(validateCoverageResultsFilePath('/readable.json')).toBeValid();
  });

  it('should return valid for a symlink to a readable file', () => {
    vol.writeFileSync('/target-file.json', '{"coverage": 80}', { mode: 0o644 });
    vol.symlinkSync('/target-file.json', '/link-to-file');

    expect(validateCoverageResultsFilePath('/link-to-file')).toBeValid();
  });

  it('should handle nested paths to readable files', () => {
    vol.mkdirSync('/parent/child', { recursive: true });
    vol.writeFileSync('/parent/child/coverage.json', '{"coverage": 80}', {
      mode: 0o644,
    });

    expect(
      validateCoverageResultsFilePath('/parent/child/coverage.json')
    ).toBeValid();
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateCoverageResultsFilePath('/broken-link')).toBeError(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return valid for empty file', () => {
    vol.writeFileSync('/empty.json', '', { mode: 0o644 });

    expect(validateCoverageResultsFilePath('/empty.json')).toBeValid();
  });

  it('should handle files with various permission modes set during creation', () => {
    vol.writeFileSync('/readable-644.json', '{"coverage": 80}', {
      mode: 0o644,
    });
    vol.writeFileSync('/readable-755.json', '{"coverage": 80}', {
      mode: 0o755,
    });
    vol.writeFileSync('/readable-777.json', '{"coverage": 80}', {
      mode: 0o777,
    });

    expect(validateCoverageResultsFilePath('/readable-644.json')).toBeValid();
    expect(validateCoverageResultsFilePath('/readable-755.json')).toBeValid();
    expect(validateCoverageResultsFilePath('/readable-777.json')).toBeValid();
  });
});
