import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { matchPattern } from './matchPattern';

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

    it('handles full absolute paths in monorepo structure', () => {
      const result = matchPattern({
        filePath:
          '/home/user/code/monorepo/packages/client/test/rateLimitError.test.ts',
        pattern: '**/*.test.ts',
      });

      expect(result.matches).toBe(true);
      expect(result.exitCode).toBe(0);
    });

    it('handles files in test directory (not src)', () => {
      const result = matchPattern({
        filePath: '/project/test/foo.test.ts',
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

    it('returns exit code 1 when no file path is provided', () => {
      // Clear any env var that might be set
      const originalEnv = process.env.CLAUDE_TOOL_INPUT_FILE_PATH;
      delete process.env.CLAUDE_TOOL_INPUT_FILE_PATH;

      try {
        const result = matchPattern({
          pattern: '**/*.test.ts',
        });

        expect(result.exitCode).toBe(1);
        expect(result.error).toContain('No file path provided');
      } finally {
        // Restore env var
        if (originalEnv !== undefined) {
          process.env.CLAUDE_TOOL_INPUT_FILE_PATH = originalEnv;
        }
      }
    });
  });

  describe('environment variable reading', () => {
    it('reads file path from CLAUDE_TOOL_INPUT_FILE_PATH when not provided as argument', () => {
      const originalEnv = process.env.CLAUDE_TOOL_INPUT_FILE_PATH;
      process.env.CLAUDE_TOOL_INPUT_FILE_PATH = '/src/foo/bar.test.ts';

      try {
        const result = matchPattern({
          pattern: '**/*.test.ts',
        });

        expect(result.matches).toBe(true);
        expect(result.exitCode).toBe(0);
      } finally {
        // Restore env var
        if (originalEnv !== undefined) {
          process.env.CLAUDE_TOOL_INPUT_FILE_PATH = originalEnv;
        } else {
          delete process.env.CLAUDE_TOOL_INPUT_FILE_PATH;
        }
      }
    });

    it('prefers explicit file path over environment variable', () => {
      const originalEnv = process.env.CLAUDE_TOOL_INPUT_FILE_PATH;
      process.env.CLAUDE_TOOL_INPUT_FILE_PATH = '/src/foo/bar.ts'; // Non-matching

      try {
        const result = matchPattern({
          filePath: '/src/foo/bar.test.ts', // Matching
          pattern: '**/*.test.ts',
        });

        expect(result.matches).toBe(true);
        expect(result.exitCode).toBe(0);
      } finally {
        // Restore env var
        if (originalEnv !== undefined) {
          process.env.CLAUDE_TOOL_INPUT_FILE_PATH = originalEnv;
        } else {
          delete process.env.CLAUDE_TOOL_INPUT_FILE_PATH;
        }
      }
    });

    it('reads pattern from COVERAGE_RATCHET_TEST_PATTERN_BASE64 when not provided as argument', () => {
      const originalPatternEnv =
        process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64;
      // Base64 encode '**/*.test.ts'
      process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64 = Buffer.from(
        '**/*.test.ts',
        'utf-8'
      ).toString('base64');

      try {
        const result = matchPattern({
          filePath: '/src/foo/bar.test.ts',
        });

        expect(result.matches).toBe(true);
        expect(result.exitCode).toBe(0);
      } finally {
        if (originalPatternEnv !== undefined) {
          process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64 = originalPatternEnv;
        } else {
          delete process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64;
        }
      }
    });

    it('prefers explicit pattern over environment variable', () => {
      const originalPatternEnv =
        process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64;
      // Base64 encode a non-matching pattern
      process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64 = Buffer.from(
        '**/*.spec.ts',
        'utf-8'
      ).toString('base64');

      try {
        const result = matchPattern({
          filePath: '/src/foo/bar.test.ts',
          pattern: '**/*.test.ts', // Matching pattern passed explicitly
        });

        expect(result.matches).toBe(true);
        expect(result.exitCode).toBe(0);
      } finally {
        if (originalPatternEnv !== undefined) {
          process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64 = originalPatternEnv;
        } else {
          delete process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64;
        }
      }
    });

    it('returns error when no pattern is provided and env var is not set', () => {
      const originalPatternEnv =
        process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64;
      delete process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64;

      try {
        const result = matchPattern({
          filePath: '/src/foo/bar.test.ts',
        });

        expect(result.exitCode).toBe(1);
        expect(result.error).toContain('No pattern provided');
      } finally {
        if (originalPatternEnv !== undefined) {
          process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64 = originalPatternEnv;
        }
      }
    });
  });

  describe('shell execution (integration)', () => {
    // These tests verify the command works when invoked through a shell,
    // simulating how Claude CLI hooks execute commands
    const distPath = join(process.cwd(), 'dist', 'index.js');

    /**
     * Run the match-pattern command with file path passed as an argument.
     * Command format: coverage-ratchet internal match-pattern <pattern> [file-path]
     */
    const runWithFilePathArg = (
      pattern: string,
      filePath: string
    ): { exitCode: number } => {
      try {
        const command = `node "${distPath}" internal match-pattern "${pattern}" "${filePath}"`;
        execSync(command, { stdio: 'pipe' });
        return { exitCode: 0 };
      } catch (error) {
        const exitCode =
          error && typeof error === 'object' && 'status' in error
            ? (error.status as number)
            : 1;
        return { exitCode };
      }
    };

    /**
     * Run the match-pattern command with file path from environment variable.
     * This simulates how Claude CLI executes hooks.
     * Command format: coverage-ratchet internal match-pattern <pattern>
     */
    const runWithEnvVar = (
      pattern: string,
      filePath: string
    ): { exitCode: number } => {
      try {
        const command = `node "${distPath}" internal match-pattern "${pattern}"`;
        execSync(command, {
          stdio: 'pipe',
          env: {
            ...process.env,
            CLAUDE_TOOL_INPUT_FILE_PATH: filePath,
          },
        });
        return { exitCode: 0 };
      } catch (error) {
        const exitCode =
          error && typeof error === 'object' && 'status' in error
            ? (error.status as number)
            : 1;
        return { exitCode };
      }
    };

    describe('with file path argument', () => {
      it('returns exit code 0 for matching file', () => {
        const result = runWithFilePathArg(
          '**/*.test.ts',
          '/src/foo/bar.test.ts'
        );
        expect(result.exitCode).toBe(0);
      });

      it('returns exit code 2 for non-matching file', () => {
        const result = runWithFilePathArg('**/*.test.ts', '/src/foo/bar.ts');
        expect(result.exitCode).toBe(2);
      });

      it('handles brace expansion patterns', () => {
        const result = runWithFilePathArg(
          '**/*.{test,spec}.ts',
          '/src/foo/bar.test.ts'
        );
        expect(result.exitCode).toBe(0);
      });

      it('handles brace expansion with spec extension', () => {
        const result = runWithFilePathArg(
          '**/*.{test,spec}.ts',
          '/src/foo/bar.spec.ts'
        );
        expect(result.exitCode).toBe(0);
      });
    });

    describe('with environment variable (simulates Claude CLI hooks)', () => {
      it('returns exit code 0 for matching file', () => {
        const result = runWithEnvVar('**/*.test.ts', '/src/foo/bar.test.ts');
        expect(result.exitCode).toBe(0);
      });

      it('returns exit code 2 for non-matching file', () => {
        const result = runWithEnvVar('**/*.test.ts', '/src/foo/bar.ts');
        expect(result.exitCode).toBe(2);
      });

      it('handles long absolute paths in monorepo structure', () => {
        const result = runWithEnvVar(
          '**/*.test.ts',
          '/home/user/code/monorepo/packages/client/test/rateLimitError.test.ts'
        );
        expect(result.exitCode).toBe(0);
      });

      it('handles brace expansion patterns', () => {
        const result = runWithEnvVar(
          '**/*.{test,spec}.ts',
          '/src/foo/bar.test.ts'
        );
        expect(result.exitCode).toBe(0);
      });
    });
  });
});
