import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import {
  logCommand,
  logCommandComplete,
  logStderr,
  logStdout,
} from '~/logging/index.js';

export interface RunProcessOptions {
  command: string;
  args?: string[];
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  /** Input to write to stdin (if provided, stdin will be piped instead of inherited) */
  input?: string;
  /** Timeout in milliseconds. Process will be killed if it exceeds this. */
  timeoutMs?: number;
  onStdoutLine?: (line: string) => void;
  onStderrLine?: (line: string) => void;
}

export interface RunProcessResult {
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  /** Whether the process was killed due to timeout */
  timedOut?: boolean;
}

export const runProcess = async (
  options: RunProcessOptions
): Promise<RunProcessResult> => {
  const {
    command,
    args = [],
    cwd,
    env,
    input,
    timeoutMs,
    onStdoutLine,
    onStderrLine,
  } = options;

  // Log command to file if logging is enabled
  logCommand(command, args);

  return new Promise((resolve, reject) => {
    // Use 'pipe' for stdin if input is provided, otherwise inherit
    const stdinOption = input !== undefined ? 'pipe' : 'inherit';

    const childProcess = spawn(command, args, {
      cwd,
      env: env ?? process.env,
      stdio: [stdinOption, 'pipe', 'pipe'],
    });

    // Write input to stdin if provided
    if (input !== undefined && childProcess.stdin) {
      childProcess.stdin.write(input);
      childProcess.stdin.end();
    }

    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];
    let timedOut = false;
    let timeoutId: NodeJS.Timeout | undefined;

    // Set up timeout if specified
    if (timeoutMs !== undefined && timeoutMs > 0) {
      timeoutId = setTimeout(() => {
        timedOut = true;
        if (!childProcess.killed) {
          childProcess.kill('SIGTERM');
        }
      }, timeoutMs);
    }

    // stdout and stderr are always available since we set them to 'pipe'
    if (!childProcess.stdout || !childProcess.stderr) {
      reject(new Error('stdout or stderr is not available'));
      return;
    }

    const stdoutReader = createInterface({
      input: childProcess.stdout,
      crlfDelay: Number.POSITIVE_INFINITY,
    });

    const stderrReader = createInterface({
      input: childProcess.stderr,
      crlfDelay: Number.POSITIVE_INFINITY,
    });

    stdoutReader.on('line', (line) => {
      stdoutLines.push(line);
      logStdout(line);
      onStdoutLine?.(line);
    });

    stderrReader.on('line', (line) => {
      stderrLines.push(line);
      logStderr(line);
      onStderrLine?.(line);
    });

    const cleanup = () => {
      if (!childProcess.killed) {
        childProcess.kill('SIGTERM');
      }
    };

    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);

    childProcess.on('error', (error) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      process.off('SIGINT', cleanup);
      process.off('SIGTERM', cleanup);
      reject(error);
    });

    childProcess.on('exit', (code, signal) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      process.off('SIGINT', cleanup);
      process.off('SIGTERM', cleanup);
      stdoutReader.close();
      stderrReader.close();
      logCommandComplete(code);
      resolve({
        exitCode: code,
        signal,
        stdout: stdoutLines.join('\n'),
        stderr: stderrLines.join('\n'),
        timedOut,
      });
    });
  });
};
