import { describe, expect, it } from 'vitest';
import { formatToolDetail, toolFormatters, truncate } from './formatToolDetail';

describe.concurrent('truncate', () => {
  it('should return the original string when shorter than maxLength', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('should return the original string when exactly maxLength', () => {
    expect(truncate('hello', 5)).toBe('hello');
  });

  it('should truncate and add ellipsis when longer than maxLength', () => {
    expect(truncate('hello world', 5)).toBe('hello...');
  });

  it('should handle empty string', () => {
    expect(truncate('', 10)).toBe('');
  });

  it('should handle maxLength of 0', () => {
    expect(truncate('hello', 0)).toBe('...');
  });
});

describe.concurrent('toolFormatters', () => {
  it('should have configuration for Bash', () => {
    expect(toolFormatters.Bash).toEqual({
      property: 'command',
      transform: expect.any(Function),
    });
  });

  it('should have configuration for Read', () => {
    expect(toolFormatters.Read).toEqual({ property: 'file_path' });
  });

  it('should have configuration for Write', () => {
    expect(toolFormatters.Write).toEqual({ property: 'file_path' });
  });

  it('should have configuration for Edit', () => {
    expect(toolFormatters.Edit).toEqual({ property: 'file_path' });
  });

  it('should have configuration for Task', () => {
    expect(toolFormatters.Task).toEqual({ property: 'description' });
  });

  it('should have configuration for Glob', () => {
    expect(toolFormatters.Glob).toEqual({ property: 'pattern' });
  });

  it('should have configuration for Grep', () => {
    expect(toolFormatters.Grep).toEqual({ property: 'pattern' });
  });

  it('should truncate Bash commands at 100 characters', () => {
    const longCommand = 'a'.repeat(150);
    const result = toolFormatters.Bash.transform?.(longCommand);
    expect(result).toBe(`${'a'.repeat(100)}...`);
  });
});

describe.concurrent('formatToolDetail', () => {
  describe('known tools with valid input', () => {
    const validCases = [
      ['Bash', { command: 'npm test' }, 'Bash: npm test'],
      ['Read', { file_path: '/path/to/file.ts' }, 'Read: /path/to/file.ts'],
      ['Write', { file_path: '/path/to/file.ts' }, 'Write: /path/to/file.ts'],
      ['Edit', { file_path: '/path/to/file.ts' }, 'Edit: /path/to/file.ts'],
      ['Task', { description: 'Analyze code' }, 'Task: Analyze code'],
      ['Glob', { pattern: '**/*.ts' }, 'Glob: **/*.ts'],
      ['Grep', { pattern: 'function\\s+' }, 'Grep: function\\s+'],
    ] as const;

    it.each(
      validCases
    )('should format %s tool with its expected property', (toolName, input, expected) => {
      expect(formatToolDetail(toolName, input)).toBe(expected);
    });
  });

  describe('Bash command truncation', () => {
    it('should not truncate commands at 100 characters or less', () => {
      const command = 'a'.repeat(100);
      expect(formatToolDetail('Bash', { command })).toBe(`Bash: ${command}`);
    });

    it('should truncate commands longer than 100 characters', () => {
      const command = 'a'.repeat(150);
      const result = formatToolDetail('Bash', { command });
      expect(result).toBe(`Bash: ${'a'.repeat(100)}...`);
    });
  });

  describe('fallback to generic message', () => {
    it('should return generic message for unknown tool', () => {
      expect(formatToolDetail('CustomTool', { foo: 'bar' })).toBe(
        'Using tool: CustomTool'
      );
    });

    it('should return generic message when input is undefined', () => {
      expect(formatToolDetail('Read', undefined)).toBe('Using tool: Read');
    });

    it('should return generic message when expected property is missing', () => {
      expect(formatToolDetail('Read', { other: 'value' })).toBe(
        'Using tool: Read'
      );
    });

    it('should return generic message when expected property is undefined', () => {
      expect(formatToolDetail('Read', { file_path: undefined })).toBe(
        'Using tool: Read'
      );
    });

    it('should return generic message when expected property is empty string', () => {
      expect(formatToolDetail('Read', { file_path: '' })).toBe(
        'Using tool: Read'
      );
    });
  });

  describe('tools with missing expected properties', () => {
    const missingPropertyCases = [
      ['Bash', { other: 'value' }],
      ['Read', { content: 'data' }],
      ['Write', { content: 'data' }],
      ['Edit', { old: 'a', new: 'b' }],
      ['Task', { prompt: 'something' }],
      ['Glob', { path: '/some/path' }],
      ['Grep', { file: 'test.ts' }],
    ] as const;

    it.each(
      missingPropertyCases
    )('should return generic message for %s without expected property', (toolName, input) => {
      expect(formatToolDetail(toolName, input)).toBe(`Using tool: ${toolName}`);
    });
  });
});
