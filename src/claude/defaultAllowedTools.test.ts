import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ALLOWED_TOOLS,
  type DefaultAllowedTool,
} from './defaultAllowedTools.js';

describe('DEFAULT_ALLOWED_TOOLS', () => {
  it('should export a non-empty array', () => {
    expect(Array.isArray(DEFAULT_ALLOWED_TOOLS)).toBe(true);
    expect(DEFAULT_ALLOWED_TOOLS.length).toBeGreaterThan(0);
  });

  it('should include file manipulation tools', () => {
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Read');
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Write');
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Edit');
  });

  it('should include search tools', () => {
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Glob');
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Grep');
  });

  it('should include npm test command pattern', () => {
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Bash(npm test*)');
  });

  it('should include pnpm test command patterns', () => {
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Bash(pnpm test*)');
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Bash(pnpm vitest*)');
  });

  it('should include yarn test command pattern', () => {
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Bash(yarn test*)');
  });

  it('should include npx vitest command pattern', () => {
    expect(DEFAULT_ALLOWED_TOOLS).toContain('Bash(npx vitest*)');
  });

  it('should be readonly', () => {
    // TypeScript ensures this at compile time with `as const`
    // At runtime, we can verify the array structure is what we expect
    const tools: readonly string[] = DEFAULT_ALLOWED_TOOLS;
    expect(tools).toBe(DEFAULT_ALLOWED_TOOLS);
  });

  it('should have all unique values', () => {
    const uniqueTools = new Set(DEFAULT_ALLOWED_TOOLS);
    expect(uniqueTools.size).toBe(DEFAULT_ALLOWED_TOOLS.length);
  });

  describe('DefaultAllowedTool type', () => {
    it('should match the array values', () => {
      // This is a compile-time check but we can verify at runtime
      const tool: DefaultAllowedTool = DEFAULT_ALLOWED_TOOLS[0];
      expect(DEFAULT_ALLOWED_TOOLS).toContain(tool);
    });
  });
});

describe('contract test: DEFAULT_ALLOWED_TOOLS patterns', () => {
  // Contract tests to validate the tool patterns work as expected
  // These patterns are used with the Claude CLI --allowedTools flag

  it('should have Bash patterns with wildcard syntax', () => {
    const bashPatterns = DEFAULT_ALLOWED_TOOLS.filter((tool) =>
      tool.startsWith('Bash(')
    );

    expect(bashPatterns.length).toBeGreaterThan(0);

    for (const pattern of bashPatterns) {
      // Each Bash pattern should end with *) for wildcard matching
      expect(pattern).toMatch(/^Bash\(.+\*\)$/);
    }
  });

  it('should not include dangerous bash patterns', () => {
    const bashPatterns = DEFAULT_ALLOWED_TOOLS.filter((tool) =>
      tool.startsWith('Bash(')
    );

    // Verify no dangerous patterns are included
    const dangerousPatterns = ['rm -rf', 'rm -r', 'sudo', '>', '>>', '|'];
    for (const pattern of bashPatterns) {
      for (const dangerous of dangerousPatterns) {
        expect(pattern).not.toContain(dangerous);
      }
    }
  });

  it('should include patterns for common JS/TS test runners', () => {
    const bashPatterns = DEFAULT_ALLOWED_TOOLS.filter((tool) =>
      tool.startsWith('Bash(')
    );

    // Should cover common test runner commands
    const testPatterns = bashPatterns.filter(
      (p) => p.includes('test') || p.includes('vitest') || p.includes('jest')
    );
    expect(testPatterns.length).toBeGreaterThan(0);
  });
});
