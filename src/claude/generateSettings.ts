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
 * Creates a command that checks if a file path matches the test file pattern.
 *
 * Uses the coverage-ratchet internal match-pattern subcommand for reliable glob matching.
 * - Exit code 0: File matches pattern (allow the operation)
 * - Exit code 2: File does not match pattern (block the operation)
 *
 * @param pattern - Glob pattern to match against
 * @returns Shell command string
 */
const createFileFilterCommand = (pattern: string): string => {
  // Use the coverage-ratchet internal match-pattern subcommand for proper glob matching
  // The subcommand handles all glob patterns including ** and {test,spec} alternatives
  return `coverage-ratchet internal match-pattern "$CLAUDE_TOOL_INPUT_FILE_PATH" "${pattern}"`;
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
