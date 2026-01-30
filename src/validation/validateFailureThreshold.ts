import { error, ok, type ValidationResult } from './ValidationResult.js';

/**
 * Validates a failure threshold value.
 * Must be a positive integer (1 or greater).
 */
export const validateFailureThreshold = (
  value: string | undefined
): ValidationResult => {
  if (!value || value.trim() === '') {
    return error('Please enter a value.');
  }

  const trimmed = value.trim();

  // Check if it's a valid number (reject NaN, Infinity, etc.)
  const num = Number(trimmed);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return error('Please enter a valid number.');
  }

  // Check if it contains a decimal point (must be whole number)
  if (trimmed.includes('.')) {
    return error('Failure threshold must be a whole number.');
  }

  // Check if it's a positive integer
  if (!Number.isInteger(num) || num <= 0) {
    return error('Failure threshold must be a positive integer.');
  }

  return ok();
};
