import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateTestingGuidelinesPath } from './validateTestingGuidelinesPath.js';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('validateTestingGuidelinesPath', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return valid when value is undefined (optional field)', () => {
    expect(validateTestingGuidelinesPath(undefined)).toBeValid();
  });

  it('should return valid when value is empty string (optional field)', () => {
    expect(validateTestingGuidelinesPath('')).toBeValid();
  });

  it('should return error when file does not exist', () => {
    expect(validateTestingGuidelinesPath('/non-existent-file.md')).toBeError(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should return error when path is a directory', () => {
    vol.mkdirSync('/test-dir', { recursive: true });

    expect(validateTestingGuidelinesPath('/test-dir')).toBeError(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return error when path is a symlink to a directory', () => {
    vol.mkdirSync('/target-dir', { recursive: true });
    vol.symlinkSync('/target-dir', '/link-to-dir');

    expect(validateTestingGuidelinesPath('/link-to-dir')).toBeError(
      "That path isn't a file. Please provide a path to a file."
    );
  });

  it('should return valid for a valid readable file', () => {
    vol.writeFileSync(
      '/guidelines.md',
      '# Testing Guidelines\n\nContent here',
      {
        mode: 0o644,
      }
    );

    expect(validateTestingGuidelinesPath('/guidelines.md')).toBeValid();
  });

  it('should return valid for a symlink to a valid readable file', () => {
    vol.writeFileSync(
      '/target-guidelines.md',
      '# Testing Guidelines\n\nContent here',
      {
        mode: 0o644,
      }
    );
    vol.symlinkSync('/target-guidelines.md', '/link-to-guidelines');

    expect(validateTestingGuidelinesPath('/link-to-guidelines')).toBeValid();
  });

  it('should handle nested paths to readable files', () => {
    vol.mkdirSync('/parent/child', { recursive: true });
    vol.writeFileSync(
      '/parent/child/guidelines.md',
      '# Testing Guidelines\n\nContent here',
      {
        mode: 0o644,
      }
    );

    expect(
      validateTestingGuidelinesPath('/parent/child/guidelines.md')
    ).toBeValid();
  });

  it('should return error for broken symbolic link', () => {
    vol.symlinkSync('/non-existent-target', '/broken-link');

    expect(validateTestingGuidelinesPath('/broken-link')).toBeError(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  });

  it('should accept various text file extensions', () => {
    vol.writeFileSync('/guidelines.txt', 'Guidelines content', { mode: 0o644 });
    vol.writeFileSync('/guidelines.rst', 'Guidelines content', { mode: 0o644 });
    vol.writeFileSync('/TESTING', 'Guidelines content', { mode: 0o644 });

    expect(validateTestingGuidelinesPath('/guidelines.txt')).toBeValid();
    expect(validateTestingGuidelinesPath('/guidelines.rst')).toBeValid();
    expect(validateTestingGuidelinesPath('/TESTING')).toBeValid();
  });
});
