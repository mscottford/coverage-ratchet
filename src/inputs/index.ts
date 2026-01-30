import type { RunCommandOptions } from '~/cli/run/index';
import type { ProjectOptions } from '~/types';
import { collectCliInputs } from './collectCliInputs';
import { collectInteractiveInputs } from './collectInteractiveInputs';

export { collectCliInputs } from './collectCliInputs';
export { collectInteractiveInputs } from './collectInteractiveInputs';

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
