import { minimatch } from 'minimatch';

/**
 * Options for the match-pattern command
 */
export interface MatchPatternOptions {
  filePath: string;
  pattern: string;
}

/**
 * Result of the pattern matching operation
 */
export interface MatchPatternResult {
  matches: boolean;
  exitCode: number;
}

/**
 * Normalizes a file path for consistent matching.
 * Strips leading slashes if the pattern doesn't start with a slash,
 * allowing relative patterns to match absolute paths.
 */
const normalizePath = (filePath: string, pattern: string): string => {
  // If the pattern doesn't start with a slash but the path does,
  // strip the leading slash from the path for consistent matching
  if (!pattern.startsWith('/') && filePath.startsWith('/')) {
    return filePath.slice(1);
  }
  return filePath;
};

/**
 * Checks if a file path matches a glob pattern.
 *
 * Exit codes:
 * - 0: File matches the pattern (allow operation)
 * - 2: File does not match the pattern (block operation)
 *
 * @param options - The file path and pattern to match
 * @returns Result indicating if the file matches and the exit code
 */
export const matchPattern = (
  options: MatchPatternOptions
): MatchPatternResult => {
  const { filePath, pattern } = options;

  // Normalize the path for consistent matching
  const normalizedPath = normalizePath(filePath, pattern);

  // Use minimatch with appropriate options for glob matching
  const matches = minimatch(normalizedPath, pattern, {
    // Match dotfiles if they're explicitly in the pattern
    dot: true,
    // Enable brace expansion for patterns like {test,spec}
    nobrace: false,
    // Enable extended glob patterns
    noext: false,
  });

  return {
    matches,
    // Exit code 0 = allow, 2 = block (Claude CLI hook convention)
    exitCode: matches ? 0 : 2,
  };
};
