import type { ProjectOptions } from '~/types';
import type { RunCommandOptions } from './configureRunCommand';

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
      options.commitAuthorEmail ?? 'coverage-ratchet@users.noreply.github.com',
    additionalAllowedTools: options.additionalAllowedTools,
    logFilePath: options.logFile,
  };
};
