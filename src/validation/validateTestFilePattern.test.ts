import { describe, expect, it } from 'vitest';
import { validateTestFilePattern } from './validateTestFilePattern.js';

describe.concurrent('validateTestFilePattern', () => {
  it('should return error when value is undefined', () => {
    expect(validateTestFilePattern(undefined)).toBeError(
      'Please enter a pattern.'
    );
  });

  it('should return error when value is empty string', () => {
    expect(validateTestFilePattern('')).toBeError('Please enter a pattern.');
  });

  it('should return error when value is whitespace only', () => {
    expect(validateTestFilePattern('   ')).toBeError('Please enter a pattern.');
  });

  it('should return valid for simple glob pattern with extension', () => {
    expect(validateTestFilePattern('*.test.ts')).toBeValid();
  });

  it('should return valid for glob pattern with directory wildcard', () => {
    expect(validateTestFilePattern('**/*.test.ts')).toBeValid();
  });

  it('should return valid for glob pattern with multiple extensions', () => {
    expect(validateTestFilePattern('**/*.{test,spec}.{ts,tsx}')).toBeValid();
  });

  it('should return valid for glob pattern with specific directory', () => {
    expect(validateTestFilePattern('src/**/*.test.ts')).toBeValid();
  });

  it('should return valid for glob pattern with question mark wildcard', () => {
    expect(validateTestFilePattern('test?.ts')).toBeValid();
  });

  it('should return valid for glob pattern with character class', () => {
    expect(validateTestFilePattern('test[0-9].ts')).toBeValid();
  });

  it('should return valid for simple filename pattern', () => {
    expect(validateTestFilePattern('test.ts')).toBeValid();
  });

  it('should return valid for pattern with negation', () => {
    expect(validateTestFilePattern('!**/node_modules/**')).toBeValid();
  });

  it('should handle pattern with leading/trailing whitespace by trimming', () => {
    expect(validateTestFilePattern('  **/*.test.ts  ')).toBeValid();
  });

  it('should return error for pattern with unclosed brace', () => {
    expect(validateTestFilePattern('**/*.{test,spec')).toBeError(
      'Invalid glob pattern: unclosed brace.'
    );
  });

  it('should return error for pattern with unclosed bracket', () => {
    expect(validateTestFilePattern('test[0-9.ts')).toBeError(
      'Invalid glob pattern: unclosed bracket.'
    );
  });

  it('should return valid for deeply nested pattern', () => {
    expect(validateTestFilePattern('src/**/tests/**/*.test.ts')).toBeValid();
  });

  it('should return valid for pattern with extglob', () => {
    expect(validateTestFilePattern('**/*.+(spec|test).ts')).toBeValid();
  });
});
