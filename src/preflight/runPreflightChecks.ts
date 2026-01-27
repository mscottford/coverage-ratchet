import { type ClaudeCliCheckResult, checkClaudeCli } from './checkClaudeCli';
import {
  type GhAuthCheckResult,
  type GhCliCheckResult,
  checkGhAuth,
  checkGhCli,
} from './checkGhCli';
import { type GitCliCheckResult, checkGitCli } from './checkGitCli';
import { type GitStateCheckResult, checkGitState } from './checkGitState';

export interface PreflightCheckOptions {
  projectPath: string;
  branchName: string;
  useWorktree: boolean;
  continueExisting: boolean;
  createPullRequest: boolean;
}

export interface PreflightCheckResults {
  claudeCli: ClaudeCliCheckResult;
  gitCli: GitCliCheckResult;
  gitState: GitStateCheckResult;
  ghCli?: GhCliCheckResult;
  ghAuth?: GhAuthCheckResult;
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

  // Run required checks
  const claudeCliResult = await checkClaudeCli();
  if (!claudeCliResult.success) {
    errors.push(claudeCliResult.errorMessage);
  }

  const gitCliResult = await checkGitCli();
  if (!gitCliResult.success) {
    errors.push(gitCliResult.errorMessage);
  }

  const gitStateResult = await checkGitState({
    projectPath: options.projectPath,
    branchName: options.branchName,
    useWorktree: options.useWorktree,
    continueExisting: options.continueExisting,
  });
  if (!gitStateResult.success) {
    errors.push(gitStateResult.errorMessage);
  }

  // Run optional gh checks only if PR creation is enabled
  let ghCliResult: GhCliCheckResult | undefined;
  let ghAuthResult: GhAuthCheckResult | undefined;

  if (options.createPullRequest) {
    ghCliResult = await checkGhCli();
    if (!ghCliResult.success) {
      errors.push(ghCliResult.errorMessage);
    }

    ghAuthResult = await checkGhAuth();
    if (!ghAuthResult.success) {
      errors.push(ghAuthResult.errorMessage);
    }
  }

  return {
    success: errors.length === 0,
    errors,
    checkResults: {
      claudeCli: claudeCliResult,
      gitCli: gitCliResult,
      gitState: gitStateResult,
      ghCli: ghCliResult,
      ghAuth: ghAuthResult,
    },
  };
};
