import type { Command } from 'commander';

/**
 * Options parsed from the run command.
 * All fields are optional since they may come from interactive prompts instead.
 */
export interface RunCommandOptions {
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
  baseBranch?: string;
  continue?: boolean;
  failureThreshold?: number;
  testTimeout?: number;
  claudeTimeout?: number;
  createPullRequest?: boolean;
  commitAuthorName?: string;
  commitAuthorEmail?: string;
  additionalAllowedTools?: string[];
  logFile?: string;
}

/**
 * Configures the run command on the given program.
 *
 * @param program - The Commander program to add the run command to
 * @param handler - Callback invoked when the run command is executed
 */
export const configureRunCommand = (
  program: Command,
  handler: (options: RunCommandOptions) => void
): void => {
  program
    .command('run')
    .description(
      'Run a code coverage improvement loop until a specified coverage threshold is met'
    )
    .option('--no-interactive', 'Run in non-interactive mode')
    .option('--project <path>', 'Path to the project directory', process.cwd())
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
    .option(
      '--no-worktree',
      'Do not use a Git worktree (worktree enabled by default)'
    )
    .option(
      '--branch-name <name>',
      'Branch name for coverage improvements',
      'coverage-ratchet'
    )
    .option('--base-branch <name>', 'Base branch to merge PR into', 'main')
    .option('--no-continue', 'Start fresh instead of continuing previous run')
    .option(
      '--failure-threshold <number>',
      'Number of consecutive failures before stopping',
      (value: string) => Number.parseInt(value, 10),
      5
    )
    .option(
      '--test-timeout <minutes>',
      'Timeout for test script execution in minutes',
      (value: string) => Number.parseInt(value, 10),
      5
    )
    .option(
      '--claude-timeout <minutes>',
      'Timeout for Claude process execution in minutes',
      (value: string) => Number.parseInt(value, 10),
      20
    )
    .option(
      '--no-create-pull-request',
      'Do not create a PR (PR creation enabled by default)'
    )
    .option(
      '--commit-author-name <name>',
      'Name to use as the commit author',
      'Coverage Ratchet'
    )
    .option(
      '--commit-author-email <email>',
      'Email to use as the commit author',
      'coverage-ratchet@jupiterone.com'
    )
    .option(
      '--additional-allowed-tools <tools>',
      'Comma-separated list of additional Claude tools to allow (appends to defaults)',
      (value: string) => value.split(',').map((t) => t.trim())
    )
    .option(
      '--log-file <path>',
      'Path to a log file for CLI output (useful for debugging)'
    )
    .action((opts) => {
      handler({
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
        baseBranch: opts.baseBranch,
        continue: opts.continue,
        failureThreshold: opts.failureThreshold,
        testTimeout: opts.testTimeout,
        claudeTimeout: opts.claudeTimeout,
        createPullRequest: opts.createPullRequest,
        commitAuthorName: opts.commitAuthorName,
        commitAuthorEmail: opts.commitAuthorEmail,
        additionalAllowedTools: opts.additionalAllowedTools,
        logFile: opts.logFile,
      });
    });
};
