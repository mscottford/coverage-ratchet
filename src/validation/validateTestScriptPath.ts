import fs from 'node:fs';
import { type ValidationResult, error, ok } from './ValidationResult.js';

export const validateTestScriptPath = (
  testScriptPath: string | undefined
): ValidationResult => {
  if (!testScriptPath) {
    return error('Please enter a path.');
  }

  if (!fs.existsSync(testScriptPath)) {
    return error(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  }

  const stats = fs.statSync(testScriptPath);
  if (!stats.isFile()) {
    return error("That path isn't a file. Please provide a path to a file.");
  }

  try {
    fs.accessSync(testScriptPath, fs.constants.X_OK);
  } catch {
    return error(
      "That file isn't executable. Please make it executable or provide a different file."
    );
  }

  return ok();
};
