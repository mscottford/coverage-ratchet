import fs from 'node:fs';
import path from 'node:path';
import { isDirectory } from './isDirectory.js';

/**
 * Checks if a directory is both readable and writable.
 * Returns true only if the path is a directory (or symlink to a directory) that can be read and written to.
 */
export const isReadableWritableDirectory = (dirPath: string): boolean => {
  try {
    // First check if it's a directory (handles symlinks via statSync)
    if (!isDirectory(dirPath)) {
      return false;
    }

    // The `memfs` library's `accessSync` function does not actually check permissions. Since we're using `memfs` for
    // testing, we need to ensure the directory is writable by attempting to write a temporary file to it.
    const testFilePath = path.join(dirPath, '.__test_write__.tmp');
    fs.writeFileSync(testFilePath, 'test');
    const contents = fs.readFileSync(testFilePath, 'utf8');
    fs.unlinkSync(testFilePath);
    return contents === 'test';
  } catch {
    return false;
  }
};
