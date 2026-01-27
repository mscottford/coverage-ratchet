import { runProcess } from '~/process/runProcess.js';

type ClaudeResult =
  | { success: true; output: string }
  | { success: false; errorMessage: string };

interface InvokeClaudeOptions {
  /** The prompt to send to Claude */
  prompt: string;
  /** Working directory for Claude to operate in */
  workingDirectory: string;
  /** Optional list of tools Claude is allowed to use */
  allowedTools?: string[];
  /** Optional path to a settings file with hook configuration */
  settingsPath?: string;
}

/**
 * Invokes the Claude CLI with a prompt.
 *
 * @param options - Configuration for the Claude invocation
 * @returns Result with output on success, or error message on failure
 */
export const invokeClaude = async (
  options: InvokeClaudeOptions
): Promise<ClaudeResult> => {
  const { prompt, workingDirectory, allowedTools, settingsPath } = options;

  try {
    const args = ['--print', prompt];

    if (allowedTools && allowedTools.length > 0) {
      args.push('--allowedTools', allowedTools.join(','));
    }

    if (settingsPath) {
      args.push('--settings', settingsPath);
    }

    const result = await runProcess({
      command: 'claude',
      args,
      cwd: workingDirectory,
    });

    if (result.signal) {
      return {
        success: false,
        errorMessage: `Claude was terminated by signal ${result.signal}.`,
      };
    }

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `: ${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Claude invocation failed with exit code ${result.exitCode}${stderrMessage}`,
      };
    }

    return {
      success: true,
      output: result.stdout,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to invoke Claude: ${message}`,
    };
  }
};
