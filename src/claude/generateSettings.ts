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
  /** Optional log file path for debugging hook execution */
  logFilePath?: string;
}

/**
 * Escapes characters that are special to the shell inside double quotes.
 * Used only for log file paths, not for the pattern (which uses env vars).
 *
 * @param value - String to escape
 * @returns Escaped string safe for use in double-quoted shell arguments
 */
const escapeForShell = (value: string): string => {
  return value.replace(/(["$`\\])/g, '\\$1');
};

/**
 * Encodes a pattern as base64 to safely pass it through shell commands.
 * This avoids all shell escaping issues entirely.
 *
 * @param pattern - The pattern to encode
 * @returns Base64 encoded pattern
 */
const encodePattern = (pattern: string): string => {
  return Buffer.from(pattern, 'utf-8').toString('base64');
};

/**
 * Generates a shell command that outputs an ISO timestamp.
 * Uses Node.js instead of `date -Iseconds` for cross-platform compatibility
 * (GNU date options don't work on macOS).
 *
 * @returns Shell command that outputs an ISO timestamp
 */
const generateTimestampCommand = (): string => {
  return "node -e 'process.stdout.write(new Date().toISOString())'";
};

/**
 * Creates a command that checks if a file path matches the test file pattern.
 *
 * Uses the coverage-ratchet internal match-pattern subcommand for reliable glob matching.
 * The file path is read from CLAUDE_TOOL_INPUT_FILE_PATH environment variable (set by Claude CLI).
 * The pattern is passed via COVERAGE_RATCHET_TEST_PATTERN environment variable (base64 encoded)
 * to avoid shell injection vulnerabilities.
 *
 * Exit codes:
 * - 0: File matches pattern (allow the operation)
 * - 2: File does not match pattern (block the operation)
 *
 * @param pattern - Glob pattern to match against
 * @param logFilePath - Optional log file path for debugging
 * @returns Shell command string
 */
const createFileFilterCommand = (
  pattern: string,
  logFilePath?: string
): string => {
  // Encode the pattern as base64 to avoid shell injection vulnerabilities.
  // The match-pattern command will decode and use it from the environment variable.
  const encodedPattern = encodePattern(pattern);

  // Set the pattern via environment variable and call the match command without arguments.
  // This completely avoids shell parsing of the user-controlled pattern.
  const matchCommand = `COVERAGE_RATCHET_TEST_PATTERN_BASE64="${encodedPattern}" coverage-ratchet internal match-pattern`;

  if (logFilePath) {
    const escapedLogFilePath = escapeForShell(logFilePath);
    const timestampCmd = generateTimestampCommand();

    // Build the logging wrapper command in parts for readability
    const logEntry = `echo "[$(${timestampCmd})] Hook: file_path=$CLAUDE_TOOL_INPUT_FILE_PATH pattern=${pattern}" >> "${escapedLogFilePath}"`;
    const logResult = `echo "[$(${timestampCmd})] Hook result: exit_code=$code" >> "${escapedLogFilePath}"`;

    // Wrap command with logging to debug hook execution
    return `(${logEntry}; ${matchCommand}; code=$?; ${logResult}; exit $code)`;
  }

  return matchCommand;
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
export const generateSettings = ({
  testFilePattern,
}: GenerateSettingsOptions): ClaudeSettings => {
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
