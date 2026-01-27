import { runProcess } from '~/process/runProcess.js';

type BranchResult =
  | { success: true }
  | { success: false; errorMessage: string };

interface CreateBranchOptions {
  /** Path to the repository */
  repoPath: string;
  /** Name of the branch to create */
  branchName: string;
  /** Base branch or commit to create from (defaults to HEAD) */
  baseBranch?: string;
}

interface CheckoutBranchOptions {
  /** Path to the repository */
  repoPath: string;
  /** Name of the branch to checkout */
  branchName: string;
  /** Whether to create the branch if it doesn't exist */
  createIfNotExists?: boolean;
}

/**
 * Creates a new Git branch.
 *
 * @param options - Configuration for creating the branch
 * @returns Result indicating success or failure with error message
 */
export const createBranch = async (
  options: CreateBranchOptions
): Promise<BranchResult> => {
  const { repoPath, branchName, baseBranch } = options;

  try {
    const args = baseBranch
      ? ['branch', branchName, baseBranch]
      : ['branch', branchName];

    const result = await runProcess({
      command: 'git',
      args,
      cwd: repoPath,
    });

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `: ${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Failed to create branch${stderrMessage}`,
      };
    }

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to create branch: ${message}`,
    };
  }
};

/**
 * Checks out a Git branch.
 *
 * @param options - Configuration for checking out the branch
 * @returns Result indicating success or failure with error message
 */
export const checkoutBranch = async (
  options: CheckoutBranchOptions
): Promise<BranchResult> => {
  const { repoPath, branchName, createIfNotExists = false } = options;

  try {
    const args = createIfNotExists
      ? ['checkout', '-b', branchName]
      : ['checkout', branchName];

    const result = await runProcess({
      command: 'git',
      args,
      cwd: repoPath,
    });

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `: ${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Failed to checkout branch${stderrMessage}`,
      };
    }

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to checkout branch: ${message}`,
    };
  }
};
