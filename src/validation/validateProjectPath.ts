import fs from 'node:fs';
import { isDirectory } from '../fileSystem/isDirectory.js';
import { isReadableWritableDirectory } from '../fileSystem/isReadableWritableDirectory.js';
import { type ValidationResult, error, ok } from './ValidationResult.js';

export const validateProjectPath = (
  value: string | undefined
): ValidationResult => {
  if (!value) {
    return error('Please enter a path.');
  }

  if (!fs.existsSync(value)) {
    return error("That path doesn't exist. Please provide one that does.");
  }

  if (!isDirectory(value)) {
    return error(
      "That path isn't a directory or a symlink to a directory. Please provide a path that is."
    );
  }

  if (!isReadableWritableDirectory(value)) {
    return error(
      "That path isn't a readable and writable directory. Please provide one that is."
    );
  }

  return ok();
};
