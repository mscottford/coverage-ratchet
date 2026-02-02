import fs from 'node:fs';
import { isExecutable } from '~/fileSystem/isExecutable';
import { error, ok, type ValidationResult } from './ValidationResult';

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

  if (!isExecutable(stats)) {
    return error(
      "That file isn't executable. Please make it executable or provide a different file."
    );
  }

  return ok();
};
