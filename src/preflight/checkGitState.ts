import {
  branchExists,
  isGitRepository,
  isWorkingDirectoryClean,
  worktreeExists,
} from '~/git/repository';

export interface GitStateCheckOptions {
  projectPath: string;
  branchName: string;
  useWorktree: boolean;
  continueExisting: boolean;
}

export type GitStateCheckResult =
  | { success: true }
  | { success: false; errorMessage: string };

/**
 * Validates the Git state of the project for the coverage improvement workflow.
 *
 * Checks:
 * 1. Project is a Git repository
 * 2. Working directory is clean (no uncommitted changes)
 * 3. If starting new run: branch/worktree should not exist
 * 4. If continuing: branch/worktree should exist
 */
export const checkGitState = async (
  options: GitStateCheckOptions
): Promise<GitStateCheckResult> => {
  const { projectPath, branchName, useWorktree, continueExisting } = options;

  // Check if project is a Git repository
  const isRepo = await isGitRepository(projectPath);
  if (!isRepo) {
    return {
      success: false,
      errorMessage:
        'The project directory is not a Git repository. Please initialize git or choose a different directory.',
    };
  }

  // Check if working directory is clean
  const isClean = await isWorkingDirectoryClean(projectPath);
  if (!isClean) {
    return {
      success: false,
      errorMessage:
        'The working directory has uncommitted changes. Please commit or stash your changes before running coverage-ratchet.',
    };
  }

  // Check branch/worktree state based on mode
  if (useWorktree) {
    const worktreeExistsForBranch = await worktreeExists(
      projectPath,
      branchName
    );

    if (continueExisting && !worktreeExistsForBranch) {
      return {
        success: false,
        errorMessage: `Worktree for branch "${branchName}" does not exist. Cannot continue from a previous run. Use --no-continue to start a new run.`,
      };
    }

    if (!continueExisting && worktreeExistsForBranch) {
      return {
        success: false,
        errorMessage: `Worktree for branch "${branchName}" already exists. Use --continue to resume, or remove the worktree first.`,
      };
    }
  } else {
    const branchExistsInRepo = await branchExists(projectPath, branchName);

    if (continueExisting && !branchExistsInRepo) {
      return {
        success: false,
        errorMessage: `Branch "${branchName}" does not exist. Cannot continue from a previous run. Use --no-continue to start a new run.`,
      };
    }

    if (!continueExisting && branchExistsInRepo) {
      return {
        success: false,
        errorMessage: `Branch "${branchName}" already exists. Use --continue to resume, or delete the branch first.`,
      };
    }
  }

  return { success: true };
};
