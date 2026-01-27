/**
 * Logger interface matching the @clack/prompts log contract.
 *
 * This allows functions to receive logging callbacks that can be wired
 * to @clack/prompts log functions or any other logging implementation.
 */
export interface Logger {
  /** Display informational messages */
  info: (message: string) => void;
  /** Display success messages */
  success: (message: string) => void;
  /** Display step progression messages */
  step: (message: string) => void;
  /** Display warning messages */
  warn: (message: string) => void;
  /** Display error messages */
  error: (message: string) => void;
  /** Display general messages */
  message: (message: string) => void;
}

/**
 * TaskLog interface matching the @clack/prompts taskLog return type.
 *
 * Used for rendering continuous output from long-running operations.
 */
export interface TaskLog {
  /** Output a line of text during execution */
  message: (line: string) => void;
  /** Display completion with success state */
  success: (message: string) => void;
  /** Display completion with error state */
  error: (message: string) => void;
}

/**
 * Options for creating a TaskLog instance.
 * Matches the @clack/prompts taskLog options.
 */
export interface TaskLogOptions {
  /** The primary heading displayed for the task log output */
  title: string;
  /** Max number of lines to retain in active buffer */
  limit?: number;
  /** Vertical padding between log sections (defaults to 1) */
  spacing?: number;
  /** Keep removed lines for display on completion */
  retainLog?: boolean;
}

/**
 * Factory function to create TaskLog instances.
 * Matches the @clack/prompts taskLog() signature.
 */
export type TaskLogFactory = (options: TaskLogOptions) => TaskLog;

/**
 * A no-op logger that silently discards all messages.
 * Useful as a default when no logger is provided.
 */
export const noopLogger: Logger = {
  info: () => {},
  success: () => {},
  step: () => {},
  warn: () => {},
  error: () => {},
  message: () => {},
};

/**
 * A no-op TaskLog that silently discards all messages.
 * Useful as a default when no taskLog is provided.
 */
export const noopTaskLog: TaskLog = {
  message: () => {},
  success: () => {},
  error: () => {},
};

/**
 * A no-op TaskLog factory that returns a TaskLog that discards all messages.
 */
export const noopTaskLogFactory: TaskLogFactory = () => noopTaskLog;
