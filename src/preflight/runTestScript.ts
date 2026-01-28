import { existsSync } from 'node:fs';
import { runProcess } from '~/process/runProcess.js';

type TestScriptResult =
  | { success: true }
  | { success: false; errorMessage: string };

interface RunTestScriptOptions {
  testScriptPath: string;
  coverageReportPath: string;
  workingDirectory: string;
  /** Timeout in milliseconds. Test script will be killed if it exceeds this. */
  timeoutMs?: number;
}

export const runTestScript = async (
  options: RunTestScriptOptions
): Promise<TestScriptResult> => {
  const { testScriptPath, coverageReportPath, workingDirectory, timeoutMs } =
    options;

  try {
    const result = await runProcess({
      command: testScriptPath,
      cwd: workingDirectory,
      timeoutMs,
    });

    if (result.timedOut) {
      const timeoutMinutes = timeoutMs ? Math.round(timeoutMs / 60000) : 0;
      return {
        success: false,
        errorMessage: `Test script timed out after ${timeoutMinutes} minute(s).`,
      };
    }

    if (result.signal) {
      return {
        success: false,
        errorMessage: `Test script was terminated by signal ${result.signal}.`,
      };
    }

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `\n${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Test script failed with exit code ${result.exitCode}.${stderrMessage}`,
      };
    }

    if (!existsSync(coverageReportPath)) {
      return {
        success: false,
        errorMessage: `Coverage report was not generated at expected path: ${coverageReportPath}`,
      };
    }

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to execute test script: ${message}`,
    };
  }
};
