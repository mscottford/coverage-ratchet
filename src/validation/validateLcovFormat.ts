import fs from 'node:fs';
import { type ValidationResult, error, ok } from './ValidationResult.js';

/**
 * Validates that a file is in LCOV format.
 * Checks for the presence of SF: (source file) markers which are required in LCOV files.
 */
export const validateLcovFormat = (filePath: string): ValidationResult => {
  if (!fs.existsSync(filePath)) {
    return error(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  }

  const content = fs.readFileSync(filePath, 'utf-8');

  if (content.trim() === '') {
    return error('The file is empty. Please provide a valid LCOV file.');
  }

  // LCOV files must contain SF: markers for source files
  // This is case-sensitive as per the LCOV format specification
  if (!content.includes('SF:')) {
    return error(
      'The file does not appear to be in LCOV format. LCOV files should contain SF: (source file) markers.'
    );
  }

  return ok();
};
