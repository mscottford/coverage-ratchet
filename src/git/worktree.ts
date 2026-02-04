import { logToFile } from '~/logging/fileLogger';
import { runProcess } from '~/process/runProcess';

type WorktreeResult =
  | { success: true; worktreePath: string }
  | { success: false; errorMessage: string };

type RemoveWorktreeResult =
  | { success: true }
  | { success: false; errorMessage: string };

interface CreateWorktreeOptions {
  /** Path to the main repository */
  repoPath: string;
  /** Name of the branch for the worktree */
  branchName: string;
  /** Path where the worktree will be created */
  worktreePath: string;
  /** Whether to create a new branch (default: true) */
  createBranch?: boolean;
}

interface RemoveWorktreeOptions {
  /** Path to the main repository */
  repoPath: string;
  /** Path to the worktree to remove */
  worktreePath: string;
  /** Whether to force removal even with uncommitted changes */
  force?: boolean;
}

/**
 * Creates a new Git worktree.
 *
 * @param options - Configuration for creating the worktree
 * @returns Result indicating success with worktree path, or failure with error message
 */
export const createWorktree = async ({
  repoPath,
  branchName,
  worktreePath,
  createBranch = true,
}: CreateWorktreeOptions): Promise<WorktreeResult> => {
  try {
    const args = createBranch
      ? ['worktree', 'add', '-b', branchName, worktreePath]
      : ['worktree', 'add', worktreePath, branchName];

    const result = await runProcess({
      command: 'git',
      args,
      cwd: repoPath,
    });

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `: ${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Failed to create worktree${stderrMessage}`,
      };
    }

    return {
      success: true,
      worktreePath,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to create worktree: ${message}`,
    };
  }
};

/**
 * Gets the worktree path for a given branch.
 *
 * @param repoPath - Path to the main repository
 * @param branchName - Name of the branch to find
 * @returns The worktree path if found, null otherwise
 */
export const getWorktreePath = async (
  repoPath: string,
  branchName: string
): Promise<string | null> => {
  try {
    const result = await runProcess({
      command: 'git',
      args: ['worktree', 'list', '--porcelain'],
      cwd: repoPath,
    });

    if (result.exitCode !== 0) {
      return null;
    }

    // Parse porcelain output to find worktree for the branch
    // Format:
    // worktree /path/to/worktree
    // HEAD <commit>
    // branch refs/heads/<branch>
    // <blank line>
    const lines = result.stdout.split('\n');
    let currentWorktreePath: string | null = null;

    for (const line of lines) {
      if (line.startsWith('worktree ')) {
        currentWorktreePath = line.slice(9);
      } else if (line === `branch refs/heads/${branchName}`) {
        return currentWorktreePath;
      }
    }

    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logToFile(`getWorktreePath error (ignored): ${message}`);
    return null;
  }
};

/**
 * Removes a Git worktree.
 *
 * @param options - Configuration for removing the worktree
 * @returns Result indicating success or failure with error message
 */
export const removeWorktree = async ({
  repoPath,
  worktreePath,
  force = false,
}: RemoveWorktreeOptions): Promise<RemoveWorktreeResult> => {
  try {
    const args = force
      ? ['worktree', 'remove', '--force', worktreePath]
      : ['worktree', 'remove', worktreePath];

    const result = await runProcess({
      command: 'git',
      args,
      cwd: repoPath,
    });

    if (result.exitCode !== 0) {
      const stderrMessage = result.stderr ? `: ${result.stderr}` : '';
      return {
        success: false,
        errorMessage: `Failed to remove worktree${stderrMessage}`,
      };
    }

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      errorMessage: `Failed to remove worktree: ${message}`,
    };
  }
};
