import path from 'node:path';
import { checkoutBranch, createBranch } from '~/git/branch.js';
import { isWorkingDirectoryClean } from '~/git/repository.js';
import { createWorktree, getWorktreePath } from '~/git/worktree.js';
import { runBootstrapScript } from '~/preflight/runBootstrapScript.js';
import { type TaskLog, noopTaskLog } from '~/types/index.js';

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
  /** TaskLog for status updates */
  taskLog?: TaskLog;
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
    taskLog,
  } = options;
  const log = taskLog ?? noopTaskLog;

  let workingDirectory: string;

  if (useWorktree) {
    if (continueExisting) {
      log.message(`Finding existing worktree for branch "${branchName}"...`);
      const existingPath = await getWorktreePath(projectPath, branchName);
      if (!existingPath) {
        log.error(`Worktree not found for branch "${branchName}"`);
        return {
          success: false,
          errorMessage: `Worktree not found for branch "${branchName}". Cannot continue.`,
        };
      }
      workingDirectory = existingPath;
      log.message(`✓ Found worktree at ${existingPath}`);
    } else {
      log.message(`Creating worktree for branch "${branchName}"...`);
      const worktreePath = path.join(projectPath, '.worktrees', branchName);
      const createResult = await createWorktree({
        repoPath: projectPath,
        branchName,
        worktreePath,
      });
      if (!createResult.success) {
        log.error('Failed to create worktree');
        return createResult;
      }
      workingDirectory = createResult.worktreePath;
      log.message(`✓ Created worktree at ${workingDirectory}`);
    }
  } else {
    if (continueExisting) {
      log.message(`Checking out existing branch "${branchName}"...`);
      const checkoutResult = await checkoutBranch({
        repoPath: projectPath,
        branchName,
      });
      if (!checkoutResult.success) {
        log.error(`Failed to checkout branch "${branchName}"`);
        return checkoutResult;
      }
      log.message(`✓ Checked out branch "${branchName}"`);
    } else {
      log.message(`Creating branch "${branchName}"...`);
      const createResult = await createBranch({
        repoPath: projectPath,
        branchName,
      });
      if (!createResult.success) {
        log.error(`Failed to create branch "${branchName}"`);
        return createResult;
      }
      log.message(`✓ Created branch "${branchName}"`);

      log.message(`Checking out branch "${branchName}"...`);
      const checkoutResult = await checkoutBranch({
        repoPath: projectPath,
        branchName,
      });
      if (!checkoutResult.success) {
        log.error(`Failed to checkout branch "${branchName}"`);
        return checkoutResult;
      }
      log.message(`✓ Checked out branch "${branchName}"`);
    }
    workingDirectory = projectPath;
  }

  if (bootstrapScriptPath) {
    log.message('Running bootstrap script...');
  }
  const bootstrapResult = await runBootstrapScript({
    bootstrapScriptPath,
    workingDirectory,
  });
  if (!bootstrapResult.success) {
    log.error('Bootstrap script failed');
    return bootstrapResult;
  }
  if (bootstrapScriptPath) {
    log.message('✓ Bootstrap script completed');
  }

  log.message('Verifying working directory is clean...');
  const isClean = await isWorkingDirectoryClean(workingDirectory);
  if (!isClean) {
    log.error('Working directory has uncommitted changes');
    return {
      success: false,
      errorMessage:
        'The working directory has uncommitted changes after running the bootstrap script. The bootstrap script should not leave uncommitted changes.',
    };
  }
  log.message('✓ Working directory is clean');

  log.success('Environment setup complete');
  return {
    success: true,
    workingDirectory,
  };
};
