import { Command } from 'commander';
import type { ProjectOptions } from '~/types';

/**
 * Options parsed from CLI arguments.
 * All fields are optional since they may come from interactive prompts instead.
 */
export interface CliOptions {
  interactive?: boolean;
  project?: string;
  testScript?: string;
  coverageReport?: string;
  bootstrapScript?: string;
  coverageThreshold?: number;
  testingGuidelines?: string;
  testfilePattern?: string;
  worktree?: boolean;
  branchName?: string;
  continue?: boolean;
  failureThreshold?: number;
  createPullRequest?: boolean;
}

export interface ParseResult {
  /** Whether a command was invoked (vs help/version shown) */
  commandInvoked: boolean;
  /** The parsed options if a command was invoked */
  options: CliOptions;
}

/**
 * Parses command line arguments and returns CLI options.
 * Returns commandInvoked: false if help/version was shown or no command given.
 */
export const parseCliOptions = (args: string[]): ParseResult => {
  const program = new Command();
  let parsedOptions: CliOptions = {};
  let commandInvoked = false;

  program
    .name('coverage-ratchet')
    .description('Automatically improve test coverage using Claude Code')
    .version('1.0.0')
    .exitOverride();

  program
    .command('run')
    .description(
      'Run a code coverage improvement loop until a specified coverage threshold is met'
    )
    .option('--interactive', 'Run in interactive mode (default)', true)
    .option('--no-interactive', 'Run in non-interactive mode')
    .option('--project <path>', 'Path to the project directory')
    .option('--test-script <path>', 'Path to the test script')
    .option('--coverage-report <path>', 'Path to the LCOV coverage report')
    .option(
      '--bootstrap-script <path>',
      'Path to the bootstrap script (optional)'
    )
    .option(
      '--coverage-threshold <percentage>',
      'Target coverage percentage (0-100)',
      Number.parseFloat
    )
    .option(
      '--testing-guidelines <path>',
      'Path to testing guidelines file (optional)'
    )
    .option('--testfile-pattern <pattern>', 'Glob pattern for test files')
    .option('--worktree', 'Use a Git worktree (default)', true)
    .option('--no-worktree', 'Do not use a Git worktree')
    .option(
      '--branch-name <name>',
      'Branch name for coverage improvements',
      'coverage-ratchet'
    )
    .option(
      '--continue',
      'Continue from previous run if exists (default)',
      true
    )
    .option('--no-continue', 'Start a new run')
    .option(
      '--failure-threshold <number>',
      'Number of consecutive failures before stopping',
      (value: string) => Number.parseInt(value, 10),
      5
    )
    .option(
      '--create-pull-request',
      'Create a PR when finished (default)',
      true
    )
    .option('--no-create-pull-request', 'Do not create a PR')
    .action((opts) => {
      commandInvoked = true;
      parsedOptions = {
        interactive: opts.interactive,
        project: opts.project,
        testScript: opts.testScript,
        coverageReport: opts.coverageReport,
        bootstrapScript: opts.bootstrapScript,
        coverageThreshold: opts.coverageThreshold,
        testingGuidelines: opts.testingGuidelines,
        testfilePattern: opts.testfilePattern,
        worktree: opts.worktree,
        branchName: opts.branchName,
        continue: opts.continue,
        failureThreshold: opts.failureThreshold,
        createPullRequest: opts.createPullRequest,
      };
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
export const validateRequiredOptions = (options: CliOptions): string[] => {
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
  options: CliOptions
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
    createPullRequest: options.createPullRequest ?? true,
  };
};
