import { runProcess } from '~/process/runProcess';

/**
 * Checks if the given directory is inside a Git repository.
 */
export const isGitRepository = async (path: string): Promise<boolean> => {
  try {
    const result = await runProcess({
      command: 'git',
      args: ['rev-parse', '--is-inside-work-tree'],
      cwd: path,
    });
    return result.exitCode === 0;
  } catch {
    return false;
  }
};

/**
 * Checks if the Git working directory is clean (no uncommitted changes).
 */
export const isWorkingDirectoryClean = async (
  path: string
): Promise<boolean> => {
  try {
    const result = await runProcess({
      command: 'git',
      args: ['status', '--porcelain'],
      cwd: path,
    });
    return result.exitCode === 0 && result.stdout.trim() === '';
  } catch {
    return false;
  }
};

/**
 * Checks if a branch exists in the repository.
 */
export const branchExists = async (
  repoPath: string,
  branchName: string
): Promise<boolean> => {
  try {
    const result = await runProcess({
      command: 'git',
      args: ['rev-parse', '--verify', `refs/heads/${branchName}`],
      cwd: repoPath,
    });
    return result.exitCode === 0;
  } catch {
    return false;
  }
};

/**
 * Checks if a worktree exists for the given branch.
 */
export const worktreeExists = async (
  repoPath: string,
  branchName: string
): Promise<boolean> => {
  try {
    const result = await runProcess({
      command: 'git',
      args: ['worktree', 'list', '--porcelain'],
      cwd: repoPath,
    });
    if (result.exitCode !== 0) {
      return false;
    }
    // Look for a worktree with the matching branch
    return result.stdout.includes(`branch refs/heads/${branchName}`);
  } catch {
    return false;
  }
};

/**
 * Gets the current branch name, or null if in detached HEAD state or on error.
 */
export const getCurrentBranch = async (
  repoPath: string
): Promise<string | null> => {
  try {
    const result = await runProcess({
      command: 'git',
      args: ['rev-parse', '--abbrev-ref', 'HEAD'],
      cwd: repoPath,
    });
    if (result.exitCode !== 0) {
      return null;
    }
    const branch = result.stdout.trim();
    // In detached HEAD state, git returns "HEAD"
    if (branch === 'HEAD') {
      return null;
    }
    return branch;
  } catch {
    return null;
  }
};
