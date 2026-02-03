import { runProcess } from '~/process/runProcess';
import { noopTaskLogFactory, type TaskLogFactory } from '~/types/index';
import { processStreamingLine } from './parseStreamingOutput';

type ClaudeResult =
  | { success: true; output: string }
  | { success: false; errorMessage: string };

interface ProcessResultOptions {
  result: {
    timedOut?: boolean;
    signal?: string | null;
    exitCode: number | null;
    stdout: string;
    stderr: string;
  };
  timeoutMs?: number;
  finalResult?: string;
  claudeLog: { error: (msg: string) => void; success: (msg: string) => void };
}

/**
 * Processes the result of a Claude CLI invocation and returns the appropriate ClaudeResult.
 */
const processClaudeResult = ({
  result,
  timeoutMs,
  finalResult,
  claudeLog,
}: ProcessResultOptions): ClaudeResult => {
  if (result.timedOut) {
    const timeoutMinutes = timeoutMs ? Math.round(timeoutMs / 60000) : 0;
    claudeLog.error('Claude timed out');
    return {
      success: false,
      errorMessage: `Claude timed out after ${timeoutMinutes} minute(s).`,
    };
  }

  if (result.signal) {
    claudeLog.error('Claude terminated');
    return {
      success: false,
      errorMessage: `Claude was terminated by signal ${result.signal}.`,
    };
  }

  if (result.exitCode !== 0) {
    claudeLog.error('Claude failed');
    const stderrMessage = result.stderr ? `: ${result.stderr}` : '';
    return {
      success: false,
      errorMessage: `Claude invocation failed with exit code ${result.exitCode}${stderrMessage}`,
    };
  }

  claudeLog.success('Claude completed');
  return {
    success: true,
    output: finalResult ?? result.stdout,
  };
};

interface InvokeClaudeOptions {
  /** The prompt to send to Claude */
  prompt: string;
  /** Working directory for Claude to operate in */
  workingDirectory: string;
  /** List of tools Claude is allowed to use */
  allowedTools: string[];
  /** Optional path to a settings file with hook configuration */
  settingsPath?: string;
  /** Optional timeout in milliseconds */
  timeoutMs?: number;
  /** Optional factory for creating a TaskLog to stream Claude's output */
  createTaskLog?: TaskLogFactory;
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
  const {
    prompt,
    workingDirectory,
    allowedTools,
    settingsPath,
    timeoutMs,
    createTaskLog,
  } = options;

  const taskLogFactory = createTaskLog ?? noopTaskLogFactory;
  const claudeLog = taskLogFactory({ title: 'Claude' });

  try {
    const args = ['--print', '--verbose', '--output-format', 'stream-json'];

    if (allowedTools.length > 0) {
      args.push('--allowedTools', allowedTools.join(','));
    }

    if (settingsPath) {
      args.push('--settings', settingsPath);
    }

    // Capture the final result from streaming output
    let finalResult: string | undefined;

    const result = await runProcess({
      command: 'claude',
      args,
      cwd: workingDirectory,
      input: prompt,
      timeoutMs,
      onStdoutLine: (line) => {
        const { messages, finalResult: result } = processStreamingLine(line);
        for (const message of messages) {
          claudeLog.message(message);
        }
        if (result !== undefined) {
          finalResult = result;
        }
      },
      onStderrLine: (line) => claudeLog.message(line),
    });

    return processClaudeResult({
      result,
      timeoutMs,
      finalResult,
      claudeLog,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    claudeLog.error('Claude failed');
    return {
      success: false,
      errorMessage: `Failed to invoke Claude: ${message}`,
    };
  }
};
