import fs from 'node:fs';
import { type ValidationResult, error, ok } from './ValidationResult.js';

export const validateCoverageResultsFilePath = (
  filePath: string | undefined
): ValidationResult => {
  if (!filePath) {
    return error('Please enter a path.');
  }

  if (!fs.existsSync(filePath)) {
    return error(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  }

  const stats = fs.statSync(filePath);
  if (!stats.isFile()) {
    return error("That path isn't a file. Please provide a path to a file.");
  }

  try {
    fs.accessSync(filePath, fs.constants.R_OK);
  } catch {
    return error(
      "That file isn't readable. Please provide a file that can be read."
    );
  }

  return ok();
};
