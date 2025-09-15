import fs from 'node:fs';

/**
 * Determines if a path represents a directory.
 * Returns true for directories and symbolic links that point to directories.
 */
export const isDirectory = (path: string): boolean => {
  try {
    // `fs.statSync` follows symbolic links, so if the symlink points to a directory, `isDirectory()` will return
    // `true` in that case.
    const stats = fs.statSync(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
};
