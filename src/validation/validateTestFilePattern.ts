import { error, ok, type ValidationResult } from './ValidationResult.js';

/**
 * Checks if a string has balanced pairs of opening and closing characters.
 * Returns true if balanced, false if unclosed or mismatched.
 */
const hasBalancedPairs = (
  value: string,
  openChar: string,
  closeChar: string
): boolean => {
  let depth = 0;
  for (const char of value) {
    if (char === openChar) {
      depth++;
    }
    if (char === closeChar) {
      depth--;
    }
    if (depth < 0) {
      return false;
    }
  }
  return depth === 0;
};

/**
 * Validates a glob pattern for test files.
 * Checks that the pattern is not empty and has valid syntax.
 */
export const validateTestFilePattern = (
  pattern: string | undefined
): ValidationResult => {
  if (!pattern || pattern.trim() === '') {
    return error('Please enter a pattern.');
  }

  const trimmed = pattern.trim();

  if (!hasBalancedPairs(trimmed, '{', '}')) {
    return error('Invalid glob pattern: unclosed brace.');
  }

  if (!hasBalancedPairs(trimmed, '[', ']')) {
    return error('Invalid glob pattern: unclosed bracket.');
  }

  return ok();
};
