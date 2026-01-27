import { runProcess } from '~/process/runProcess.js';

type BootstrapScriptResult =
  | { success: true }
  | { success: false; errorMessage: string };

interface RunBootstrapScriptOptions {
  bootstrapScriptPath: string | undefined;
  workingDirectory: string;
}

export const runBootstrapScript = async (
  options: RunBootstrapScriptOptions
): Promise<BootstrapScriptResult> => {
  const { bootstrapScriptPath, workingDirectory } = options;

  if (!bootstrapScriptPath) {
    return { success: true };
  }

  try {
    const result = await runProcess({
      command: bootstrapScriptPath,
      cwd: workingDirectory,
    });

    if (result.signal) {
      return {
        success: false,
        errorMessage: `Bootstrap script was terminated by signal ${result.signal}.`,
      };
    }

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `\n${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Bootstrap script failed with exit code ${result.exitCode}.${stderrMessage}`,
      };
    }

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to execute bootstrap script: ${message}`,
    };
  }
};
