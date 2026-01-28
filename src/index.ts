#!/usr/bin/env node
import { intro, log, outro, taskLog } from '@clack/prompts';
import { parseCliOptions } from '~/cli/parseCliOptions';
import { collectInputs } from '~/inputs';
import { initFileLogger } from '~/logging/index.js';
import { runCoverageRatchet } from '~/runner';
import type { TaskLogFactory, TaskLogOptions } from '~/types/index.js';

// Track if we're shutting down to prevent multiple cleanup attempts
let isShuttingDown = false;

/**
 * Creates a TaskLogFactory that wraps @clack/prompts taskLog.
 * Always uses retainLog: true and showLog: true for success/error.
 */
const createClackTaskLogFactory = (): TaskLogFactory => {
  return (options: TaskLogOptions) => {
    const clackTaskLog = taskLog({
      ...options,
      retainLog: true,
    });
    return {
      message: (msg: string) => clackTaskLog.message(msg),
      success: (msg: string) => clackTaskLog.success(msg, { showLog: true }),
      error: (msg: string) => clackTaskLog.error(msg, { showLog: true }),
    };
  };
};

/**
 * Handle graceful shutdown on SIGINT/SIGTERM
 */
const handleShutdown = (signal: string) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  log.warn(`\nReceived ${signal}. Shutting down gracefully...`);
  process.exit(130); // Standard exit code for SIGINT
};

// Register signal handlers
process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

/**
 * Main entry point for coverage-ratchet CLI
 */
const main = async (): Promise<void> => {
  const parseResult = parseCliOptions(process.argv.slice(2));

  // If no command was invoked (help/version shown, or no args), exit cleanly
  if (!parseResult.commandInvoked) {
    process.exit(0);
  }

  intro('Welcome to Coverage Ratchet!');
  log.message(
    "Let's upgrade your project's test coverage with some help from Claude Code."
  );

  // Collect inputs (interactive or from CLI options)
  const projectOptions = await collectInputs(parseResult.options);

  // Initialize file logger if specified
  initFileLogger(projectOptions.logFilePath);

  // Run the coverage improvement workflow
  const result = await runCoverageRatchet({
    projectOptions,
    createTaskLog: createClackTaskLogFactory(),
    logger: log,
  });

  // Exit with appropriate code
  if (result.success) {
    log.message(result.summary);
    outro('Coverage improvement complete!');
    process.exit(0);
  } else {
    if (result.errorMessage) {
      log.message(result.errorMessage);
    }
    outro('Exiting.');
    process.exit(1);
  }
};

// Run main and handle any uncaught errors
main().catch((error: unknown) => {
  const errorMessage =
    error instanceof Error ? error.message : 'An unexpected error occurred';
  log.error(errorMessage);
  process.exit(1);
});
