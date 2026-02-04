import { describe, expect, it } from 'vitest';
import { validateTestFilePattern } from './validateTestFilePattern';

describe.concurrent('validateTestFilePattern', () => {
  describe('empty/missing values', () => {
    const emptyCases = [
      ['undefined', undefined],
      ['empty string', ''],
      ['whitespace only', '   '],
    ] as const;

    it.each(emptyCases)('should return error when value is %s', (_, input) => {
      expect(validateTestFilePattern(input)).toBeError(
        'Please enter a pattern.'
      );
    });
  });

  describe('valid patterns', () => {
    const validCases = [
      ['simple glob pattern with extension', '*.test.ts'],
      ['glob pattern with directory wildcard', '**/*.test.ts'],
      ['glob pattern with multiple extensions', '**/*.{test,spec}.{ts,tsx}'],
      ['glob pattern with specific directory', 'src/**/*.test.ts'],
      ['glob pattern with question mark wildcard', 'test?.ts'],
      ['glob pattern with character class', 'test[0-9].ts'],
      ['simple filename pattern', 'test.ts'],
      ['pattern with negation', '!**/node_modules/**'],
      [
        'pattern with leading/trailing whitespace (trimmed)',
        '  **/*.test.ts  ',
      ],
      ['deeply nested pattern', 'src/**/tests/**/*.test.ts'],
      ['pattern with extglob', '**/*.+(spec|test).ts'],
    ] as const;

    it.each(validCases)('should return valid for %s', (_, input) => {
      expect(validateTestFilePattern(input)).toBeValid();
    });
  });

  describe('invalid patterns', () => {
    const invalidCases = [
      [
        'pattern with unclosed brace',
        '**/*.{test,spec',
        'Invalid glob pattern: unclosed brace.',
      ],
      [
        'pattern with unclosed bracket',
        'test[0-9.ts',
        'Invalid glob pattern: unclosed bracket.',
      ],
    ] as const;

    it.each(
      invalidCases
    )('should return error for %s', (_, input, expectedError) => {
      expect(validateTestFilePattern(input)).toBeError(expectedError);
    });
  });
});
