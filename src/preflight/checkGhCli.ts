import { runProcess } from '~/process/runProcess';

export type GhCliCheckResult =
  | { success: true; version: string }
  | { success: false; errorMessage: string };

export type GhAuthCheckResult =
  | { success: true }
  | { success: false; errorMessage: string };

/**
 * Checks if the GitHub CLI (gh) is accessible by running `gh --version`.
 * Returns success with version info if the command succeeds, or an error message if it fails.
 */
export const checkGhCli = async (): Promise<GhCliCheckResult> => {
  try {
    const result = await runProcess({
      command: 'gh',
      args: ['--version'],
    });

    if (result.exitCode === 0) {
      return {
        success: true,
        version: result.stdout.trim().split('\n')[0],
      };
    }

    if (result.exitCode === 127) {
      return {
        success: false,
        errorMessage:
          'GitHub CLI (gh) is not installed or not in PATH. Please install gh and ensure it is accessible.',
      };
    }

    return {
      success: false,
      errorMessage: `GitHub CLI check failed with exit code ${result.exitCode}: ${result.stderr || result.stdout}`,
    };
  } catch (error) {
    return {
      success: false,
      errorMessage: `Failed to execute GitHub CLI: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
};

/**
 * Checks if the GitHub CLI is authenticated by running `gh auth status`.
 * Returns success if authenticated, or an error message if not.
 */
export const checkGhAuth = async (): Promise<GhAuthCheckResult> => {
  try {
    const result = await runProcess({
      command: 'gh',
      args: ['auth', 'status'],
    });

    if (result.exitCode === 0) {
      return { success: true };
    }

    return {
      success: false,
      errorMessage:
        'GitHub CLI is not authenticated. Please run `gh auth login` to authenticate.',
    };
  } catch (error) {
    return {
      success: false,
      errorMessage: `Failed to check GitHub authentication: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
};
