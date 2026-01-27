import { runProcess } from '~/process/runProcess.js';

export type CreatePrResult =
  | { success: true; prUrl: string }
  | { success: false; errorMessage: string };

interface CreatePullRequestOptions {
  /** Path to the git repository */
  repoPath: string;
  /** Title of the pull request */
  title: string;
  /** Body/description of the pull request */
  body: string;
  /** Base branch to merge into */
  baseBranch: string;
  /** Whether to create as a draft PR */
  draft?: boolean;
}

/**
 * Creates a pull request using the GitHub CLI (gh).
 *
 * @param options - PR creation options
 * @returns Result with PR URL on success, or error message on failure
 */
export const createPullRequest = async (
  options: CreatePullRequestOptions
): Promise<CreatePrResult> => {
  const { repoPath, title, body, baseBranch, draft = false } = options;

  const args = [
    'pr',
    'create',
    '--title',
    title,
    '--body',
    body,
    '--base',
    baseBranch,
  ];

  if (draft) {
    args.push('--draft');
  }

  const result = await runProcess({
    command: 'gh',
    args,
    cwd: repoPath,
  });

  if (result.exitCode !== 0) {
    return {
      success: false,
      errorMessage: result.stderr || 'Failed to create pull request',
    };
  }

  const prUrl = result.stdout.trim();

  return { success: true, prUrl };
};
