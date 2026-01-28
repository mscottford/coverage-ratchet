import { runProcess } from '~/process/runProcess';

export type CoverageRatchetCliCheckResult =
  | { success: true; version: string }
  | { success: false; errorMessage: string };

/**
 * Checks if the coverage-ratchet CLI is accessible in PATH.
 * This is required because the Claude CLI hooks use coverage-ratchet match-pattern
 * to filter file operations.
 *
 * Returns success with version info if the command succeeds, or an error message if it fails.
 */
export const checkCoverageRatchetCli =
  async (): Promise<CoverageRatchetCliCheckResult> => {
    try {
      const result = await runProcess({
        command: 'coverage-ratchet',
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
            'coverage-ratchet CLI is not in PATH. The Claude CLI hooks require coverage-ratchet to be accessible. Please ensure coverage-ratchet is installed globally or add it to your PATH.',
        };
      }

      return {
        success: false,
        errorMessage: `coverage-ratchet CLI check failed with exit code ${result.exitCode}: ${result.stderr || result.stdout}`,
      };
    } catch (error) {
      return {
        success: false,
        errorMessage: `Failed to execute coverage-ratchet CLI: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  };
