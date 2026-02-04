import { Command } from 'commander';
import { configureInternalCommand } from './internal/configureInternalCommand';
// @ts-expect-error - macro import attribute not recognized by TypeScript
import { getPackageVersion } from './macros.ts' with { type: 'macro' };
import { configureRunCommand } from './run/configureRunCommand';

const version = getPackageVersion();

export type { RunCommandOptions } from './run/configureRunCommand';

/**
 * Handles command line arguments for the coverage-ratchet CLI.
 * Configures all commands (run, internal) and executes the appropriate handler.
 *
 * @param args - Command line arguments to handle
 */
export const handleCli = async (args: string[]): Promise<void> => {
  const program = new Command();

  program
    .name('coverage-ratchet')
    .description('Automatically improve test coverage using Claude Code')
    .version(version)
    .exitOverride();

  configureRunCommand(program);

  configureInternalCommand(program);

  try {
    await program.parseAsync(args, { from: 'user' });
  } catch (error) {
    if (error instanceof Error) {
      // Unknown option without subcommand - provide helpful message
      if (error.message.includes('unknown option')) {
        const hasSubcommand = args.length > 0 && !args[0].startsWith('-');
        if (!hasSubcommand) {
          throw new Error(
            `A subcommand is required. Use 'coverage-ratchet run [options]' or 'coverage-ratchet --help' for usage.`
          );
        }
        throw error;
      }
      // Unknown command - re-throw with the original message
      if (error.message.includes('unknown command')) {
        throw error;
      }
    }
    // Commander throws on help/version - exit cleanly
  }
};
