import { error, ok, type ValidationResult } from './ValidationResult.js';

export const validateCoverageThreshold = (
  value: string | undefined
): ValidationResult => {
  if (!value || value.trim() === '') {
    return error('Please enter a value.');
  }

  // Allow trailing % symbol
  const trimmed = value.trim().replace(/%$/, '');
  const num = Number(trimmed);

  if (Number.isNaN(num)) {
    return error('Please enter a valid number.');
  }

  if (num < 0 || num > 100) {
    return error('Coverage threshold must be between 0 and 100.');
  }

  return ok();
};
