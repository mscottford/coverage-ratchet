import fs from 'node:fs';
import { isExecutable } from '~/fileSystem/isExecutable';
import { error, ok, type ValidationResult } from './ValidationResult';

export const validateBootstrapScriptPath = (
  bootstrapScriptPath: string | undefined
): ValidationResult => {
  // Bootstrap script is optional - empty values are valid
  if (!bootstrapScriptPath) {
    return ok();
  }

  if (!fs.existsSync(bootstrapScriptPath)) {
    return error(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  }

  const stats = fs.statSync(bootstrapScriptPath);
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
