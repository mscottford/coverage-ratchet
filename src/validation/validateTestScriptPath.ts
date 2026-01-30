import fs from 'node:fs';
import { error, ok, type ValidationResult } from './ValidationResult.js';

/**
 * Check if a file has any execute permission (user, group, or other).
 * Uses statSync which correctly follows symlinks.
 */
const isExecutable = (stats: fs.Stats): boolean => {
  const S_IXUSR = 0o100; // User execute
  const S_IXGRP = 0o010; // Group execute
  const S_IXOTH = 0o001; // Other execute
  return (stats.mode & (S_IXUSR | S_IXGRP | S_IXOTH)) !== 0;
};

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
