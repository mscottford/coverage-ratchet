import { minimatch } from 'minimatch';

/**
 * Options for the match-pattern command
 */
export interface MatchPatternOptions {
  /** File path to check. If not provided, reads from CLAUDE_TOOL_INPUT_FILE_PATH env var. */
  filePath?: string;
  /** Pattern to match. If not provided, reads from COVERAGE_RATCHET_TEST_PATTERN env var. */
  pattern?: string;
}

/**
 * Result of the pattern matching operation
 */
export interface MatchPatternResult {
  matches: boolean;
  exitCode: number;
  /** Error message if the operation failed */
  error?: string;
}

/**
 * Normalizes a file path for consistent matching.
 * Strips leading slashes if the pattern doesn't start with a slash,
 * allowing relative patterns to match absolute paths.
 *
 * **Behavior notes:**
 * - When the pattern is relative (e.g., `src/**\/*.test.ts`) and the file path
 *   is absolute (e.g., `/src/foo.test.ts`), the leading slash is removed
 *   from the path to enable matching.
 * - This means `/src/foo.test.ts` becomes `src/foo.test.ts` which matches
 *   the pattern `src/**\/*.test.ts`.
 * - However, `/other/src/foo.test.ts` becomes `other/src/foo.test.ts` which
 *   would NOT match `src/**\/*.test.ts` (this is expected behavior since
 *   the file is not under the `src/` directory root).
 * - For patterns like `**\/*.test.ts`, any absolute path will match as long
 *   as the filename matches, since `**` matches any directory depth.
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
 * The file path can be provided directly or read from the CLAUDE_TOOL_INPUT_FILE_PATH
 * environment variable (which is set by Claude CLI when executing hooks).
 *
 * Exit codes:
 * - 0: File matches the pattern (allow operation)
 * - 1: Error (missing file path)
 * - 2: File does not match the pattern (block operation)
 *
 * @param options - The pattern to match, and optionally the file path
 * @returns Result indicating if the file matches and the exit code
 */
export const matchPattern = ({
  filePath: providedFilePath,
  pattern: providedPattern,
}: MatchPatternOptions): MatchPatternResult => {
  // Get file path from options or environment variable
  const filePath = providedFilePath ?? process.env.CLAUDE_TOOL_INPUT_FILE_PATH;

  if (!filePath) {
    return {
      matches: false,
      exitCode: 1,
      error:
        'No file path provided. Pass as argument or set CLAUDE_TOOL_INPUT_FILE_PATH environment variable.',
    };
  }

  // Get pattern from options or environment variable (base64 encoded for safety)
  let pattern = providedPattern;

  if (!pattern && process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64) {
    // Decode base64 pattern from environment variable
    try {
      pattern = Buffer.from(
        process.env.COVERAGE_RATCHET_TEST_PATTERN_BASE64,
        'base64'
      ).toString('utf-8');
    } catch {
      return {
        matches: false,
        exitCode: 1,
        error:
          'Failed to decode base64 pattern from COVERAGE_RATCHET_TEST_PATTERN_BASE64.',
      };
    }
  }

  if (!pattern) {
    return {
      matches: false,
      exitCode: 1,
      error:
        'No pattern provided. Pass as argument or set COVERAGE_RATCHET_TEST_PATTERN_BASE64 environment variable.',
    };
  }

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
