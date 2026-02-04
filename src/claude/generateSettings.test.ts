import { describe, expect, it } from 'vitest';
import { generateSettings } from './generateSettings';

/**
 * Helper to decode the base64 pattern from a command string
 */
const decodePatternFromCommand = (command: string): string | null => {
  const match = command.match(/COVERAGE_RATCHET_TEST_PATTERN_BASE64="([^"]+)"/);
  if (!match) {
    return null;
  }
  return Buffer.from(match[1], 'base64').toString('utf-8');
};

describe('generateSettings', () => {
  describe('basic structure', () => {
    it('returns valid settings object', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });

      expect(settings).toHaveProperty('hooks');
    });

    it('includes PreToolUse hook for file filtering', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });

      expect(settings.hooks).toHaveProperty('PreToolUse');
      expect(Array.isArray(settings.hooks.PreToolUse)).toBe(true);
      expect(settings.hooks.PreToolUse.length).toBeGreaterThan(0);
    });
  });

  describe('Edit tool filtering', () => {
    it('creates hook matcher for Edit tool', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook).toBeDefined();
    });

    it('uses coverage-ratchet internal match-pattern subcommand', () => {
      const settings = generateSettings({
        testFilePattern: 'src/**/*.spec.tsx',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].type).toBe('command');
      expect(editHook?.hooks[0].command).toContain(
        'coverage-ratchet internal match-pattern'
      );
      // Pattern is passed via base64 encoded environment variable
      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('src/**/*.spec.tsx');
    });
  });

  describe('Write tool filtering', () => {
    it('creates hook matcher for Write tool', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const writeHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Write'
      );

      expect(writeHook).toBeDefined();
    });

    it('uses coverage-ratchet internal match-pattern subcommand', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.js' });
      const writeHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Write'
      );

      expect(writeHook?.hooks[0].type).toBe('command');
      expect(writeHook?.hooks[0].command).toContain(
        'coverage-ratchet internal match-pattern'
      );
      const decodedPattern = decodePatternFromCommand(
        writeHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**/*.test.js');
    });
  });

  describe('hook command behavior', () => {
    it('hook command reads file path from environment (set by Claude CLI)', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // The command passes pattern via base64 environment variable and calls match-pattern
      // File path is read from CLAUDE_TOOL_INPUT_FILE_PATH environment variable by match-pattern
      expect(editHook?.hooks[0].command).toContain(
        'COVERAGE_RATCHET_TEST_PATTERN_BASE64='
      );
      expect(editHook?.hooks[0].command).toContain(
        'coverage-ratchet internal match-pattern'
      );
    });

    it('hook command encodes the pattern as base64', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**/*.test.ts');
    });
  });

  describe('generateSettingsJson', () => {
    it('produces valid JSON string', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });

      expect(() => JSON.stringify(settings)).not.toThrow();
    });
  });

  describe('pattern handling', () => {
    it('preserves patterns with brace expansion', () => {
      const settings = generateSettings({
        testFilePattern: 'src/**/*.{test,spec}.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // The full pattern is passed to match-pattern subcommand via base64
      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('src/**/*.{test,spec}.ts');
    });

    it('preserves directory-specific patterns', () => {
      const settings = generateSettings({
        testFilePattern: 'tests/**/*.test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('tests/**/*.test.ts');
    });
  });

  describe('shell injection prevention', () => {
    it('safely handles double quotes in pattern via base64 encoding', () => {
      const settings = generateSettings({
        testFilePattern: '**/*.test"injection.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // Pattern is base64 encoded, so special characters are preserved without shell escaping
      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**/*.test"injection.ts');
    });

    it('safely handles dollar signs in pattern via base64 encoding', () => {
      const settings = generateSettings({
        testFilePattern: '**/$HOME/*.test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**/$HOME/*.test.ts');
    });

    it('safely handles backticks in pattern via base64 encoding', () => {
      const settings = generateSettings({
        testFilePattern: '**/*.`whoami`.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**/*.`whoami`.ts');
    });

    it('safely handles backslashes in pattern via base64 encoding', () => {
      const settings = generateSettings({
        testFilePattern: '**\\*.test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**\\*.test.ts');
    });

    it('safely handles pattern with multiple special characters', () => {
      const settings = generateSettings({
        testFilePattern: '**/"$`\\test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // All special characters are preserved via base64 encoding
      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('**/"$`\\test.ts');
    });

    it('safely handles shell command injection attempt via base64 encoding', () => {
      const settings = generateSettings({
        testFilePattern: '"; rm -rf /; echo "',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // The malicious pattern is safely encoded as base64
      const decodedPattern = decodePatternFromCommand(
        editHook?.hooks[0].command ?? ''
      );
      expect(decodedPattern).toBe('"; rm -rf /; echo "');
      // The command doesn't contain the raw pattern
      expect(editHook?.hooks[0].command).not.toContain('rm -rf');
    });
  });
});
