import { vol } from 'memfs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkTestingGuidelines } from './checkTestingGuidelines';

vi.mock('node:fs', (await import('~/test/mocks/memfs')).usingMemfs);

describe('checkTestingGuidelines', () => {
  beforeEach(() => {
    vol.reset();
  });

  it('should return success with content when file is readable', () => {
    const guidelinesContent = '# Testing Guidelines\n\nWrite good tests.';
    vol.fromJSON({
      '/path/to/testing-guidelines.md': guidelinesContent,
    });

    const result = checkTestingGuidelines({
      testingGuidelinesPath: '/path/to/testing-guidelines.md',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.content).toBe(guidelinesContent);
    }
  });

  it('should return error when file does not exist', () => {
    vol.fromJSON({
      '/path/to': null, // create parent directory
    });

    const result = checkTestingGuidelines({
      testingGuidelinesPath: '/path/to/nonexistent.md',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('not found');
      expect(result.errorMessage).toContain('/path/to/nonexistent.md');
    }
  });

  it('should handle empty files', () => {
    vol.fromJSON({
      '/path/to/empty.md': '',
    });

    const result = checkTestingGuidelines({
      testingGuidelinesPath: '/path/to/empty.md',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.content).toBe('');
    }
  });

  it('should handle files with special characters', () => {
    const content =
      '# Testing\n\n- Use `expect()` assertions\n- Handle "edge" cases';
    vol.fromJSON({
      '/path/to/guidelines.md': content,
    });

    const result = checkTestingGuidelines({
      testingGuidelinesPath: '/path/to/guidelines.md',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.content).toBe(content);
    }
  });
});
