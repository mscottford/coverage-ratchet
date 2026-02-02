import { Command } from 'commander';
import type { ProjectOptions } from '~/types';
import { matchPattern } from '../internal/match-pattern/index';
import {
  configureRunCommand,
  type RunCommandOptions,
} from './configureRunCommand';

export interface ParseResult {
  /** Whether a command was invoked (vs help/version shown) */
  commandInvoked: boolean;
  /** The parsed options if a command was invoked */
  options: RunCommandOptions;
}

/**
 * Parses command line arguments and returns run command options.
 * Returns commandInvoked: false if help/version was shown or no command given.
 */
export const parseRunOptions = (args: string[]): ParseResult => {
  const program = new Command();
  let parsedOptions: RunCommandOptions = {};
  let commandInvoked = false;

  program
    .name('coverage-ratchet')
    .description('Automatically improve test coverage using Claude Code')
    .version('1.0.0')
    .exitOverride();

  configureRunCommand(program, (opts) => {
    commandInvoked = true;
    parsedOptions = opts;
  });

  // Internal commands - utilities invoked by coverage-ratchet, not for direct use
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

  try {
    program.parse(args, { from: 'user' });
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
    // Commander throws on help/version - return commandInvoked: false
  }

  return { commandInvoked, options: parsedOptions };
};

/**
 * Validates that all required options are provided for non-interactive mode.
 * Returns an array of missing option names, or empty array if all are provided.
 */
export const validateRequiredOptions = (
  options: RunCommandOptions
): string[] => {
  const missing: string[] = [];

  if (!options.project) {
    missing.push('--project');
  }
  if (!options.testScript) {
    missing.push('--test-script');
  }
  if (!options.coverageReport) {
    missing.push('--coverage-report');
  }
  if (options.coverageThreshold === undefined) {
    missing.push('--coverage-threshold');
  }

  return missing;
};

/**
 * Converts validated CLI options to ProjectOptions.
 * Should only be called after validateRequiredOptions returns empty array.
 */
export const cliOptionsToProjectOptions = (
  options: RunCommandOptions
): ProjectOptions => {
  if (
    !options.project ||
    !options.testScript ||
    !options.coverageReport ||
    options.coverageThreshold === undefined
  ) {
    throw new Error(
      'Required options are missing. Call validateRequiredOptions first.'
    );
  }

  return {
    projectPath: options.project,
    testScriptPath: options.testScript,
    coverageResultsFilePath: options.coverageReport,
    bootstrapScriptPath: options.bootstrapScript,
    coverageThreshold: options.coverageThreshold,
    testingGuidelinesPath: options.testingGuidelines,
    testFilePattern: options.testfilePattern ?? '**/*.test.ts',
    useWorktree: options.worktree ?? true,
    branchName: options.branchName ?? 'coverage-ratchet',
    continueExisting: options.continue ?? true,
    failureThreshold: options.failureThreshold ?? 5,
    testTimeoutMinutes: options.testTimeout ?? 5,
    claudeTimeoutMinutes: options.claudeTimeout ?? 20,
    createPullRequest: options.createPullRequest ?? true,
    baseBranch: options.baseBranch ?? 'main',
    commitAuthorName: options.commitAuthorName ?? 'Coverage Ratchet',
    commitAuthorEmail:
      options.commitAuthorEmail ?? 'coverage-ratchet@jupiterone.com',
    additionalAllowedTools: options.additionalAllowedTools,
    logFilePath: options.logFile,
  };
};
