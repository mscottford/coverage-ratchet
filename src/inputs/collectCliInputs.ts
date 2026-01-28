import { log } from '@clack/prompts';
import {
  type RunCommandOptions,
  cliOptionsToProjectOptions,
  validateRequiredOptions,
} from '~/cli/run/index.js';
import type { ProjectOptions } from '~/types';

/**
 * Collects project options from CLI arguments.
 * Validates that all required options are present and exits with helpful
 * error messages if any are missing.
 */
export const collectCliInputs = (
  options: RunCommandOptions
): ProjectOptions => {
  const missingOptions = validateRequiredOptions(options);

  if (missingOptions.length > 0) {
    log.error(
      `Missing required options: ${missingOptions.join(', ')}\n\nIn non-interactive mode, all required options must be provided via command line arguments.\nRun with --help to see all available options, or run without --no-interactive for interactive mode.`
    );
    process.exit(1);
  }

  return cliOptionsToProjectOptions(options);
};
