import { describe, expect, it } from 'vitest';
import { generateSettings } from './generateSettings';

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
      expect(editHook?.hooks[0].command).toContain('src/**/*.spec.tsx');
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
      expect(writeHook?.hooks[0].command).toContain('**/*.test.js');
    });
  });

  describe('hook command behavior', () => {
    it('hook command reads file path from environment (set by Claude CLI)', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // The command only passes the pattern - file path is read from
      // CLAUDE_TOOL_INPUT_FILE_PATH environment variable by match-pattern
      expect(editHook?.hooks[0].command).toBe(
        'coverage-ratchet internal match-pattern "**/*.test.ts"'
      );
    });

    it('hook command includes the full pattern', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain('**/*.test.ts');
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

      // The full pattern is passed to match-pattern subcommand
      expect(editHook?.hooks[0].command).toContain('src/**/*.{test,spec}.ts');
    });

    it('preserves directory-specific patterns', () => {
      const settings = generateSettings({
        testFilePattern: 'tests/**/*.test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain('tests/**/*.test.ts');
    });
  });

  describe('shell escaping security', () => {
    it('escapes double quotes in pattern', () => {
      const settings = generateSettings({
        testFilePattern: '**/*.test"injection.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain('**/*.test\\"injection.ts');
      expect(editHook?.hooks[0].command).not.toContain(
        '**/*.test"injection.ts'
      );
    });

    it('escapes dollar signs in pattern', () => {
      const settings = generateSettings({
        testFilePattern: '**/$HOME/*.test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain('\\$HOME');
    });

    it('escapes backticks in pattern', () => {
      const settings = generateSettings({
        testFilePattern: '**/*.`whoami`.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain('\\`whoami\\`');
    });

    it('escapes backslashes in pattern', () => {
      const settings = generateSettings({
        testFilePattern: '**\\*.test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain('**\\\\*.test.ts');
    });

    it('handles pattern with multiple special characters', () => {
      const settings = generateSettings({
        testFilePattern: '**/"$`\\test.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // All special characters should be escaped
      expect(editHook?.hooks[0].command).toContain('\\"\\$\\`\\\\test.ts');
    });
  });
});
