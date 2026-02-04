import type { Command } from 'commander';
import { matchPattern } from './match-pattern/index';

/**
 * Configures the internal command with its subcommands.
 * Internal commands are utilities invoked by coverage-ratchet automatically,
 * not intended for direct user use.
 *
 * @param program - The Commander program to add the internal command to
 */
export const configureInternalCommand = (program: Command): void => {
  const internalCommand = program
    .command('internal')
    .description(
      'Internal utilities used by coverage-ratchet. These are invoked automatically and are not intended for direct use.'
    );

  internalCommand
    .command('match-pattern')
    .description(
      'Check if a file path matches a glob pattern. Exits 0 if match, 2 if no match. ' +
        'File path can be provided as argument or via CLAUDE_TOOL_INPUT_FILE_PATH env var.'
    )
    .argument('<pattern>', 'The glob pattern to match against')
    .argument(
      '[file-path]',
      'The file path to check (or set CLAUDE_TOOL_INPUT_FILE_PATH)'
    )
    .action((pattern: string, filePath?: string) => {
      // Execute match-pattern directly and exit - no need to return to main
      const result = matchPattern({ filePath, pattern });
      if (result.error) {
        console.error(result.error);
      }
      process.exit(result.exitCode);
    });
};
