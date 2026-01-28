import { describe, expect, it } from 'vitest';
import { matchPattern } from './matchPattern.js';

describe('matchPattern', () => {
  describe('simple patterns', () => {
    it('matches file with .test.ts extension', () => {
      const result = matchPattern({
        filePath: '/src/foo/bar.test.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('does not match file without .test.ts extension', () => {
      const result = matchPattern({
        filePath: '/src/foo/bar.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.matches).toBe(false);
      expect(result.exitCode).toBe(2);
    });

    it('matches file with .spec.tsx extension', () => {
      const result = matchPattern({
        filePath: '/src/components/Button.spec.tsx',
        pattern: '**/*.spec.tsx',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });
  });

  describe('brace expansion patterns', () => {
    it('matches .test.ts with {test,spec} pattern', () => {
      const result = matchPattern({
        filePath: '/src/utils/helper.test.ts',
        pattern: '**/*.{test,spec}.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('matches .spec.ts with {test,spec} pattern', () => {
      const result = matchPattern({
        filePath: '/src/utils/helper.spec.ts',
        pattern: '**/*.{test,spec}.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('does not match .unit.ts with {test,spec} pattern', () => {
      const result = matchPattern({
        filePath: '/src/utils/helper.unit.ts',
        pattern: '**/*.{test,spec}.ts',
      });

      expect(result.matches).toBe(false);
      expect(result.exitCode).toBe(2);
    });
  });

  describe('directory patterns', () => {
    it('matches files in specific directory', () => {
      const result = matchPattern({
        filePath: '/src/tests/unit/helper.test.ts',
        pattern: 'src/tests/**/*.test.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('does not match files outside specific directory', () => {
      const result = matchPattern({
        filePath: '/lib/tests/helper.test.ts',
        pattern: 'src/tests/**/*.test.ts',
      });

      expect(result.matches).toBe(false);
      expect(result.exitCode).toBe(2);
    });
  });

  describe('edge cases', () => {
    it('handles dotfiles when pattern allows', () => {
      const result = matchPattern({
        filePath: '/src/.hidden.test.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('handles deeply nested paths', () => {
      const result = matchPattern({
        filePath: '/a/b/c/d/e/f/g/h.test.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('handles paths with spaces', () => {
      const result = matchPattern({
        filePath: '/src/my folder/test file.test.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });
  });

  describe('exit codes', () => {
    it('returns exit code 0 when file matches', () => {
      const result = matchPattern({
        filePath: '/src/app.test.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.exitCode).toBe(0);
    });

    it('returns exit code 2 when file does not match', () => {
      const result = matchPattern({
        filePath: '/src/app.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.exitCode).toBe(2);
    });
  });
});
