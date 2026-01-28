import type { RunCommandOptions } from '~/cli/run/index.js';
import type { ProjectOptions } from '~/types';
import { collectCliInputs } from './collectCliInputs.js';
import { collectInteractiveInputs } from './collectInteractiveInputs.js';

export { collectCliInputs } from './collectCliInputs.js';
export { collectInteractiveInputs } from './collectInteractiveInputs.js';

/**
 * Collects project options based on the mode specified in CLI options.
 * Routes to interactive prompts if interactive mode is enabled,
 * otherwise collects from CLI arguments.
 */
export const collectInputs = async (
  options: RunCommandOptions
): Promise<ProjectOptions> => {
  if (options.interactive !== false) {
    return collectInteractiveInputs();
  }
  return collectCliInputs(options);
};
