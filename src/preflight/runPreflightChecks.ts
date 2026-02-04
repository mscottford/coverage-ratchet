import { noopTaskLog, type TaskLog } from '~/types/index';
import { type ClaudeCliCheckResult, checkClaudeCli } from './checkClaudeCli';
import {
  type ClaudeSetupCheckResult,
  checkClaudeSetup,
} from './checkClaudeSetup';
import {
  type CoverageRatchetCliCheckResult,
  checkCoverageRatchetCli,
} from './checkCoverageRatchetCli';
import {
  checkGhAuth,
  checkGhCli,
  type GhAuthCheckResult,
  type GhCliCheckResult,
} from './checkGhCli';
import { checkGitCli, type GitCliCheckResult } from './checkGitCli';
import { checkGitState, type GitStateCheckResult } from './checkGitState';
import {
  checkTestingGuidelines,
  type TestingGuidelinesCheckResult,
} from './checkTestingGuidelines';

export interface PreflightCheckOptions {
  projectPath: string;
  branchName: string;
  useWorktree: boolean;
  continueExisting: boolean;
  createPullRequest: boolean;
  /** Path to testing guidelines file (optional) */
  testingGuidelinesPath?: string;
  /** TaskLog for status updates */
  taskLog?: TaskLog;
}

export interface PreflightCheckResults {
  claudeCli: ClaudeCliCheckResult;
  claudeSetup: ClaudeSetupCheckResult;
  coverageRatchetCli: CoverageRatchetCliCheckResult;
  gitCli: GitCliCheckResult;
  gitState: GitStateCheckResult;
  ghCli?: GhCliCheckResult;
  ghAuth?: GhAuthCheckResult;
  testingGuidelines?: TestingGuidelinesCheckResult;
}

export interface PreflightResult {
  success: boolean;
  errors: string[];
  checkResults: PreflightCheckResults;
}

/**
 * Configuration for a single preflight check.
 */
interface CheckConfig<T extends { success: boolean }> {
  /** Display name for logging */
  name: string;
  /** Success message suffix (e.g., "available", "valid") */
  successSuffix: string;
  /** Failure message suffix (e.g., "not available", "invalid") */
  failureSuffix: string;
  /** Function to run the check */
  run: () => Promise<T> | T;
}

/**
 * Runs a single preflight check and handles logging/error collection.
 */
const runCheck = async <T extends { success: boolean; errorMessage?: string }>(
  config: CheckConfig<T>,
  log: TaskLog,
  errors: string[]
): Promise<T> => {
  log.message(`Checking ${config.name}...`);
  const result = await config.run();

  if (result.success) {
    log.message(`✓ ${config.name} ${config.successSuffix}`);
  } else {
    log.message(`✗ ${config.name} ${config.failureSuffix}`);
    if ('errorMessage' in result && result.errorMessage) {
      errors.push(result.errorMessage);
    }
  }

  return result;
};

/**
 * Runs all preflight checks and collects results.
 * Does not stop at the first failure - collects all errors to report together.
 */
export const runPreflightChecks = async (
  options: PreflightCheckOptions
): Promise<PreflightResult> => {
  const errors: string[] = [];
  const log = options.taskLog ?? noopTaskLog;

  // Run required checks
  const claudeCliResult = await runCheck(
    {
      name: 'Claude CLI',
      successSuffix: 'available',
      failureSuffix: 'not available',
      run: checkClaudeCli,
    },
    log,
    errors
  );

  const claudeSetupResult = await runCheck(
    {
      name: 'Claude setup',
      successSuffix: 'verified',
      failureSuffix: 'not working',
      run: () => checkClaudeSetup(options.projectPath),
    },
    log,
    errors
  );

  const coverageRatchetCliResult = await runCheck(
    {
      name: 'coverage-ratchet CLI',
      successSuffix: 'available',
      failureSuffix: 'not available',
      run: checkCoverageRatchetCli,
    },
    log,
    errors
  );

  const gitCliResult = await runCheck(
    {
      name: 'Git CLI',
      successSuffix: 'available',
      failureSuffix: 'not available',
      run: checkGitCli,
    },
    log,
    errors
  );

  const gitStateResult = await runCheck(
    {
      name: 'Git repository state',
      successSuffix: 'valid',
      failureSuffix: 'invalid',
      run: () =>
        checkGitState({
          projectPath: options.projectPath,
          branchName: options.branchName,
          useWorktree: options.useWorktree,
          continueExisting: options.continueExisting,
        }),
    },
    log,
    errors
  );

  // Run testing guidelines check only if a path is provided
  let testingGuidelinesResult: TestingGuidelinesCheckResult | undefined;
  const testingGuidelinesPath = options.testingGuidelinesPath;
  if (testingGuidelinesPath) {
    testingGuidelinesResult = await runCheck(
      {
        name: 'Testing guidelines file',
        successSuffix: 'readable',
        failureSuffix: 'not readable',
        run: () => checkTestingGuidelines({ testingGuidelinesPath }),
      },
      log,
      errors
    );
  }

  // Run optional gh checks only if PR creation is enabled
  let ghCliResult: GhCliCheckResult | undefined;
  let ghAuthResult: GhAuthCheckResult | undefined;

  if (options.createPullRequest) {
    ghCliResult = await runCheck(
      {
        name: 'GitHub CLI',
        successSuffix: 'available',
        failureSuffix: 'not available',
        run: checkGhCli,
      },
      log,
      errors
    );

    ghAuthResult = await runCheck(
      {
        name: 'GitHub',
        successSuffix: 'authenticated',
        failureSuffix: 'not authenticated',
        run: checkGhAuth,
      },
      log,
      errors
    );
  }

  const result: PreflightResult = {
    success: errors.length === 0,
    errors,
    checkResults: {
      claudeCli: claudeCliResult,
      claudeSetup: claudeSetupResult,
      coverageRatchetCli: coverageRatchetCliResult,
      gitCli: gitCliResult,
      gitState: gitStateResult,
      ghCli: ghCliResult,
      ghAuth: ghAuthResult,
      testingGuidelines: testingGuidelinesResult,
    },
  };

  if (result.success) {
    log.success('All preflight checks passed');
  } else {
    log.error('Preflight checks failed');
  }

  return result;
};
