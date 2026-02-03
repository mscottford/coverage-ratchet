import { invokeClaude } from '~/claude/invokeClaude';

export type ClaudeSetupCheckResult =
  | { success: true }
  | { success: false; errorMessage: string };

/**
 * Checks if Claude is properly set up and can execute prompts.
 * Runs a simple test prompt to verify Claude is authenticated and functional.
 */
export const checkClaudeSetup = async (
  workingDirectory: string
): Promise<ClaudeSetupCheckResult> => {
  try {
    const result = await invokeClaude({
      prompt: 'What is 2+2? Reply with just the number.',
      workingDirectory,
      allowedTools: [],
      timeoutMs: 30000, // 30 second timeout for a simple prompt
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      errorMessage: `Claude setup check failed: ${result.errorMessage}`,
    };
  } catch (error) {
    return {
      success: false,
      errorMessage: `Claude setup check failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
};
