import { runProcess } from '~/process/runProcess';

export type ClaudeCliCheckResult =
  | { success: true; version: string }
  | { success: false; errorMessage: string };

/**
 * Checks if the Claude CLI is accessible and functional by running `claude --version`.
 * Returns success with version info if the command succeeds, or an error message if it fails.
 */
export const checkClaudeCli = async (): Promise<ClaudeCliCheckResult> => {
  try {
    const result = await runProcess({
      command: 'claude',
      args: ['--version'],
    });

    if (result.exitCode === 0) {
      return {
        success: true,
        version: result.stdout.trim(),
      };
    }

    if (result.exitCode === 127) {
      return {
        success: false,
        errorMessage:
          'Claude CLI is not installed or not in PATH. Please install Claude Code and ensure it is accessible.',
      };
    }

    return {
      success: false,
      errorMessage: `Claude CLI check failed with exit code ${result.exitCode}: ${result.stderr || result.stdout}`,
    };
  } catch (error) {
    return {
      success: false,
      errorMessage: `Failed to execute Claude CLI: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
};
