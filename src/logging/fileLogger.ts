import { appendFileSync, writeFileSync } from 'node:fs';

let logFilePath: string | undefined;

/**
 * Initializes the file logger with a path.
 * If called with undefined, logging is disabled.
 */
export const initFileLogger = (path: string | undefined): void => {
  logFilePath = path;
  if (logFilePath) {
    // Clear the log file at startup
    writeFileSync(
      logFilePath,
      `=== Coverage Ratchet Log - ${new Date().toISOString()} ===\n\n`
    );
  }
};

/**
 * Logs a message to the file if logging is enabled.
 */
export const logToFile = (message: string): void => {
  if (!logFilePath) {
    return;
  }

  const timestamp = new Date().toISOString();
  appendFileSync(logFilePath, `[${timestamp}] ${message}\n`);
};

/**
 * Logs a command execution header to the file.
 */
export const logCommand = (command: string, args: string[] = []): void => {
  if (!logFilePath) {
    return;
  }

  const fullCommand = [command, ...args].join(' ');
  const timestamp = new Date().toISOString();
  appendFileSync(
    logFilePath,
    `\n[${timestamp}] === RUNNING: ${fullCommand} ===\n`
  );
};

/**
 * Logs stdout output from a command.
 */
export const logStdout = (line: string): void => {
  if (!logFilePath) {
    return;
  }
  appendFileSync(logFilePath, `  [stdout] ${line}\n`);
};

/**
 * Logs stderr output from a command.
 */
export const logStderr = (line: string): void => {
  if (!logFilePath) {
    return;
  }
  appendFileSync(logFilePath, `  [stderr] ${line}\n`);
};

/**
 * Logs command completion.
 */
export const logCommandComplete = (exitCode: number | null): void => {
  if (!logFilePath) {
    return;
  }
  appendFileSync(logFilePath, `  [exit] code=${exitCode}\n`);
};
