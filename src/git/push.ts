import { runProcess } from '~/process/runProcess.js';

export type PushResult =
  | { success: true }
  | { success: false; errorMessage: string };

interface GitPushOptions {
  /** Path to the git repository */
  repoPath: string;
  /** Name of the branch to push */
  branchName: string;
  /** Remote name (defaults to 'origin') */
  remote?: string;
}

/**
 * Pushes the specified branch to a remote repository and sets upstream tracking.
 *
 * @param options - Push options including repo path and branch name
 * @returns Result indicating success or failure
 */
export const gitPush = async (options: GitPushOptions): Promise<PushResult> => {
  const { repoPath, branchName, remote = 'origin' } = options;

  const result = await runProcess({
    command: 'git',
    args: ['push', '-u', remote, branchName],
    cwd: repoPath,
  });

  if (result.exitCode !== 0) {
    return {
      success: false,
      errorMessage: result.stderr || 'git push failed',
    };
  }

  return { success: true };
};
