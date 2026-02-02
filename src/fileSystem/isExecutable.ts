import type fs from 'node:fs';

/**
 * Check if a file has any execute permission (user, group, or other).
 * Works with Stats objects from both statSync and lstatSync.
 */
export const isExecutable = (stats: fs.Stats): boolean => {
  const S_IXUSR = 0o100; // User execute
  const S_IXGRP = 0o010; // Group execute
  const S_IXOTH = 0o001; // Other execute
  return (stats.mode & (S_IXUSR | S_IXGRP | S_IXOTH)) !== 0;
};
