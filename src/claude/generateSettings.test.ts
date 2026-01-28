import { describe, expect, it } from 'vitest';
import { generateSettings } from './generateSettings.js';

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

    it('uses shell command with extracted suffix pattern', () => {
      const settings = generateSettings({
        testFilePattern: 'src/**/*.spec.tsx',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].type).toBe('command');
      // The command extracts the suffix pattern for bash matching
      expect(editHook?.hooks[0].command).toContain('*.spec.tsx');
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

    it('uses shell command with extracted suffix pattern', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.js' });
      const writeHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Write'
      );

      expect(writeHook?.hooks[0].type).toBe('command');
      // The command extracts the suffix pattern for bash matching
      expect(writeHook?.hooks[0].command).toContain('*.test.js');
    });
  });

  describe('hook command behavior', () => {
    it('hook command exits 0 when file matches pattern', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // The command should use a pattern matching approach
      // that returns exit 0 for matches (allow) and exit 2 for non-matches (block)
      expect(editHook?.hooks[0].command).toContain('exit 0');
      expect(editHook?.hooks[0].command).toContain('exit 2');
    });

    it('hook command uses file_path from tool input', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      expect(editHook?.hooks[0].command).toContain(
        '$CLAUDE_TOOL_INPUT_FILE_PATH'
      );
    });
  });

  describe('generateSettingsJson', () => {
    it('produces valid JSON string', () => {
      const settings = generateSettings({ testFilePattern: '**/*.test.ts' });

      expect(() => JSON.stringify(settings)).not.toThrow();
    });
  });

  describe('pattern escaping', () => {
    it('handles patterns with special characters', () => {
      const settings = generateSettings({
        testFilePattern: 'src/**/*.{test,spec}.ts',
      });
      const editHook = settings.hooks.PreToolUse.find(
        (h) => h.matcher === 'Edit'
      );

      // The suffix pattern is extracted for bash matching
      expect(editHook?.hooks[0].command).toContain('*.{test,spec}.ts');
    });
  });
});
