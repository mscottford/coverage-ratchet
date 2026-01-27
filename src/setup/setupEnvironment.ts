import path from 'node:path';
import { checkoutBranch, createBranch } from '~/git/branch.js';
import { isWorkingDirectoryClean } from '~/git/repository.js';
import { createWorktree, getWorktreePath } from '~/git/worktree.js';
import { runBootstrapScript } from '~/preflight/runBootstrapScript.js';

type SetupResult =
  | { success: true; workingDirectory: string }
  | { success: false; errorMessage: string };

interface SetupEnvironmentOptions {
  /** Path to the project repository */
  projectPath: string;
  /** Name of the branch to create or use */
  branchName: string;
  /** Whether to use Git worktrees (true) or just branches (false) */
  useWorktree: boolean;
  /** Whether to continue from an existing branch/worktree */
  continueExisting: boolean;
  /** Optional path to a bootstrap script to run after setup */
  bootstrapScriptPath?: string;
}

/**
 * Sets up the environment for the coverage ratchet process.
 *
 * This function handles:
 * - Creating or finding the working environment (worktree or branch)
 * - Running the bootstrap script if provided
 *
 * @param options - Configuration for environment setup
 * @returns Result with the working directory path on success, or error message on failure
 */
export const setupEnvironment = async (
  options: SetupEnvironmentOptions
): Promise<SetupResult> => {
  const {
    projectPath,
    branchName,
    useWorktree,
    continueExisting,
    bootstrapScriptPath,
  } = options;

  let workingDirectory: string;

  if (useWorktree) {
    if (continueExisting) {
      // Find existing worktree
      const existingPath = await getWorktreePath(projectPath, branchName);
      if (!existingPath) {
        return {
          success: false,
          errorMessage: `Worktree not found for branch "${branchName}". Cannot continue.`,
        };
      }
      workingDirectory = existingPath;
    } else {
      // Create new worktree
      const worktreePath = path.join(projectPath, '.worktrees', branchName);
      const createResult = await createWorktree({
        repoPath: projectPath,
        branchName,
        worktreePath,
      });
      if (!createResult.success) {
        return createResult;
      }
      workingDirectory = createResult.worktreePath;
    }
  } else {
    // Branch mode
    if (continueExisting) {
      // Just checkout the existing branch
      const checkoutResult = await checkoutBranch({
        repoPath: projectPath,
        branchName,
      });
      if (!checkoutResult.success) {
        return checkoutResult;
      }
    } else {
      // Create new branch and checkout
      const createResult = await createBranch({
        repoPath: projectPath,
        branchName,
      });
      if (!createResult.success) {
        return createResult;
      }

      const checkoutResult = await checkoutBranch({
        repoPath: projectPath,
        branchName,
      });
      if (!checkoutResult.success) {
        return checkoutResult;
      }
    }
    workingDirectory = projectPath;
  }

  // Run bootstrap script if provided
  const bootstrapResult = await runBootstrapScript({
    bootstrapScriptPath,
    workingDirectory,
  });
  if (!bootstrapResult.success) {
    return bootstrapResult;
  }

  // Verify working directory is clean after bootstrap
  const isClean = await isWorkingDirectoryClean(workingDirectory);
  if (!isClean) {
    return {
      success: false,
      errorMessage:
        'The working directory has uncommitted changes after running the bootstrap script. The bootstrap script should not leave uncommitted changes.',
    };
  }

  return {
    success: true,
    workingDirectory,
  };
};
