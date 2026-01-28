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
  onStdoutLine?: (line: string) => void;
  onStderrLine?: (line: string) => void;
}

export interface RunProcessResult {
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export const runProcess = async (
  options: RunProcessOptions
): Promise<RunProcessResult> => {
  const { command, args = [], cwd, env, onStdoutLine, onStderrLine } = options;

  // Log command to file if logging is enabled
  logCommand(command, args);

  return new Promise((resolve, reject) => {
    const childProcess = spawn(command, args, {
      cwd,
      env: env ?? process.env,
      stdio: ['inherit', 'pipe', 'pipe'],
    });

    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];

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
      process.off('SIGINT', cleanup);
      process.off('SIGTERM', cleanup);
      reject(error);
    });

    childProcess.on('exit', (code, signal) => {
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
      });
    });
  });
};
