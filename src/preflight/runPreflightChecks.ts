import { noopTaskLog, type TaskLog } from '~/types/index';
import { type ClaudeCliCheckResult, checkClaudeCli } from './checkClaudeCli';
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
 * Runs all preflight checks and collects results.
 * Does not stop at the first failure - collects all errors to report together.
 */
export const runPreflightChecks = async (
  options: PreflightCheckOptions
): Promise<PreflightResult> => {
  const errors: string[] = [];
  const log = options.taskLog ?? noopTaskLog;

  // Run required checks
  log.message('Checking Claude CLI...');
  const claudeCliResult = await checkClaudeCli();
  if (claudeCliResult.success) {
    log.message('✓ Claude CLI available');
  } else {
    log.message('✗ Claude CLI not available');
    errors.push(claudeCliResult.errorMessage);
  }

  log.message('Checking coverage-ratchet CLI...');
  const coverageRatchetCliResult = await checkCoverageRatchetCli();
  if (coverageRatchetCliResult.success) {
    log.message('✓ coverage-ratchet CLI available');
  } else {
    log.message('✗ coverage-ratchet CLI not available');
    errors.push(coverageRatchetCliResult.errorMessage);
  }

  log.message('Checking Git CLI...');
  const gitCliResult = await checkGitCli();
  if (gitCliResult.success) {
    log.message('✓ Git CLI available');
  } else {
    log.message('✗ Git CLI not available');
    errors.push(gitCliResult.errorMessage);
  }

  log.message('Checking Git repository state...');
  const gitStateResult = await checkGitState({
    projectPath: options.projectPath,
    branchName: options.branchName,
    useWorktree: options.useWorktree,
    continueExisting: options.continueExisting,
  });
  if (gitStateResult.success) {
    log.message('✓ Git repository state valid');
  } else {
    log.message('✗ Git repository state invalid');
    errors.push(gitStateResult.errorMessage);
  }

  // Run testing guidelines check only if a path is provided
  let testingGuidelinesResult: TestingGuidelinesCheckResult | undefined;

  if (options.testingGuidelinesPath) {
    log.message('Checking testing guidelines file...');
    testingGuidelinesResult = checkTestingGuidelines({
      testingGuidelinesPath: options.testingGuidelinesPath,
    });
    if (testingGuidelinesResult.success) {
      log.message('✓ Testing guidelines file readable');
    } else {
      log.message('✗ Testing guidelines file not readable');
      errors.push(testingGuidelinesResult.errorMessage);
    }
  }

  // Run optional gh checks only if PR creation is enabled
  let ghCliResult: GhCliCheckResult | undefined;
  let ghAuthResult: GhAuthCheckResult | undefined;

  if (options.createPullRequest) {
    log.message('Checking GitHub CLI...');
    ghCliResult = await checkGhCli();
    if (ghCliResult.success) {
      log.message('✓ GitHub CLI available');
    } else {
      log.message('✗ GitHub CLI not available');
      errors.push(ghCliResult.errorMessage);
    }

    log.message('Checking GitHub authentication...');
    ghAuthResult = await checkGhAuth();
    if (ghAuthResult.success) {
      log.message('✓ GitHub authenticated');
    } else {
      log.message('✗ GitHub not authenticated');
      errors.push(ghAuthResult.errorMessage);
    }
  }

  const result: PreflightResult = {
    success: errors.length === 0,
    errors,
    checkResults: {
      claudeCli: claudeCliResult,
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
