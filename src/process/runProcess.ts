import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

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
}

export const runProcess = async (
  options: RunProcessOptions
): Promise<RunProcessResult> => {
  const { command, args = [], cwd, env, onStdoutLine, onStderrLine } = options;

  return new Promise((resolve, reject) => {
    const childProcess = spawn(command, args, {
      cwd,
      env: env ?? process.env,
      stdio: ['inherit', 'pipe', 'pipe'],
    });

    const stdoutReader = createInterface({
      input: childProcess.stdout,
      crlfDelay: Number.POSITIVE_INFINITY,
    });

    const stderrReader = createInterface({
      input: childProcess.stderr,
      crlfDelay: Number.POSITIVE_INFINITY,
    });

    stdoutReader.on('line', (line) => {
      onStdoutLine?.(line);
    });

    stderrReader.on('line', (line) => {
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
      resolve({
        exitCode: code,
        signal,
      });
    });
  });
};
