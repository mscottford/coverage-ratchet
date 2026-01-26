import fs from 'node:fs';
import { type ValidationResult, error, ok } from './ValidationResult.js';

export const validateTestingGuidelinesPath = (
  testingGuidelinesPath: string | undefined
): ValidationResult => {
  // Testing guidelines path is optional - empty values are valid
  if (!testingGuidelinesPath) {
    return ok();
  }

  if (!fs.existsSync(testingGuidelinesPath)) {
    return error(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  }

  const stats = fs.statSync(testingGuidelinesPath);
  if (!stats.isFile()) {
    return error("That path isn't a file. Please provide a path to a file.");
  }

  try {
    fs.accessSync(testingGuidelinesPath, fs.constants.R_OK);
  } catch {
    return error("That file isn't readable. Please check file permissions.");
  }

  return ok();
};
