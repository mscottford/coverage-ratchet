import { runProcess } from '~/process/runProcess';

export type GitCliCheckResult =
  | { success: true; version: string }
  | { success: false; errorMessage: string };

/**
 * Checks if Git is accessible by running `git --version`.
 * Returns success with version info if the command succeeds, or an error message if it fails.
 */
export const checkGitCli = async (): Promise<GitCliCheckResult> => {
  try {
    const result = await runProcess({
      command: 'git',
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
          'Git is not installed or not in PATH. Please install git and ensure it is accessible.',
      };
    }

    return {
      success: false,
      errorMessage: `Git check failed with exit code ${result.exitCode}: ${result.stderr || result.stdout}`,
    };
  } catch (error) {
    return {
      success: false,
      errorMessage: `Failed to execute git: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
};
