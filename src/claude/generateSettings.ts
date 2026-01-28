/**
 * Hook configuration for Claude CLI.
 * These hooks run before tool execution to filter allowed operations.
 */

interface HookCommand {
  type: 'command';
  command: string;
}

interface HookMatcher {
  matcher: string;
  hooks: HookCommand[];
}

export interface ClaudeSettings {
  hooks: {
    PreToolUse: HookMatcher[];
  };
}

interface GenerateSettingsOptions {
  /** Glob pattern for test files that Claude is allowed to create/modify */
  testFilePattern: string;
}

/**
 * Converts a glob pattern like "**\/*.test.ts" to a bash pattern matching suffix.
 * Extracts the file extension/suffix part for simple matching.
 *
 * @param pattern - Glob pattern (e.g., "**\/*.test.ts", "*.spec.js")
 * @returns Suffix pattern for bash matching (e.g., "*.test.ts", "*.spec.js")
 */
const extractSuffixPattern = (pattern: string): string => {
  // Remove leading **/ or */ to get the filename pattern
  // e.g., "**/*.test.ts" -> "*.test.ts"
  // e.g., "src/**/*.test.ts" -> "*.test.ts"
  const match = pattern.match(/\*\.[\w.]+$/);
  if (match) {
    return match[0];
  }
  // If no match, return the original pattern
  return pattern;
};

/**
 * Creates a shell command that checks if a file path matches the test file pattern.
 *
 * The command uses bash pattern matching to validate the file path.
 * - Exit code 0: File matches pattern (allow the operation)
 * - Exit code 2: File does not match pattern (block the operation)
 *
 * @param pattern - Glob pattern to match against
 * @returns Shell command string
 */
const createFileFilterCommand = (pattern: string): string => {
  // Extract the suffix pattern for bash matching
  // Bash's [[ ]] pattern matching doesn't support ** like glob does
  const suffixPattern = extractSuffixPattern(pattern);

  // Use a shell script that checks if the file path matches the pattern
  // The Claude CLI sets CLAUDE_TOOL_INPUT_FILE_PATH environment variable
  // with the file_path parameter from the tool input
  return `bash -c '[[ "$CLAUDE_TOOL_INPUT_FILE_PATH" == ${suffixPattern} ]] && exit 0 || exit 2'`;
};

/**
 * Generates Claude CLI settings with hooks to restrict file operations
 * to files matching the specified test file pattern.
 *
 * The settings configure PreToolUse hooks for Edit and Write tools
 * that block operations on files not matching the test file pattern.
 *
 * @param options - Configuration options
 * @returns Claude settings object
 */
export const generateSettings = (
  options: GenerateSettingsOptions
): ClaudeSettings => {
  const { testFilePattern } = options;
  const filterCommand = createFileFilterCommand(testFilePattern);

  return {
    hooks: {
      PreToolUse: [
        {
          matcher: 'Edit',
          hooks: [
            {
              type: 'command',
              command: filterCommand,
            },
          ],
        },
        {
          matcher: 'Write',
          hooks: [
            {
              type: 'command',
              command: filterCommand,
            },
          ],
        },
      ],
    },
  };
};
