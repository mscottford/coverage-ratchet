import { intro, log, outro, taskLog } from '@clack/prompts';
import { collectInputs } from '~/inputs';
import { initFileLogger } from '~/logging/index';
import { runCoverageRatchet } from '~/runner';
import type { TaskLogFactory, TaskLogOptions } from '~/types/index';
import type { RunCommandOptions } from './configureRunCommand';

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
 * Handler for the run command.
 * Collects inputs, runs the coverage improvement workflow, and exits.
 */
export const handleRunCommand = async (
  options: RunCommandOptions
): Promise<void> => {
  intro('Welcome to Coverage Ratchet!');
  log.message(
    "Let's upgrade your project's test coverage with some help from Claude Code."
  );

  // Collect inputs (interactive or from CLI options)
  const projectOptions = await collectInputs(options);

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
