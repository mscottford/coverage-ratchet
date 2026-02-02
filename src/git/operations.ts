import { minimatch } from 'minimatch';
import { runProcess } from '~/process/runProcess';

export type CleanResult =
  | { success: true }
  | { success: false; errorMessage: string };

export type CommitResult =
  | { success: true; commitHash: string }
  | { success: false; errorMessage: string };

interface GitCommitOptions {
  repoPath: string;
  message: string;
  authorName?: string;
  authorEmail?: string;
}

/**
 * Cleans the working directory by removing untracked files (including ignored files)
 * and resetting tracked files to their committed state.
 *
 * @param repoPath - Path to the git repository
 * @returns Result indicating success or failure
 */
export const gitClean = async (repoPath: string): Promise<CleanResult> => {
  // Remove untracked files and directories, including those in .gitignore
  const cleanResult = await runProcess({
    command: 'git',
    args: ['clean', '-fxd'],
    cwd: repoPath,
  });

  if (cleanResult.exitCode !== 0) {
    return {
      success: false,
      errorMessage: cleanResult.stderr || 'git clean failed',
    };
  }

  // Reset tracked files to committed state
  const checkoutResult = await runProcess({
    command: 'git',
    args: ['checkout', '.'],
    cwd: repoPath,
  });

  if (checkoutResult.exitCode !== 0) {
    return {
      success: false,
      errorMessage: checkoutResult.stderr || 'git checkout failed',
    };
  }

  return { success: true };
};

/**
 * Stages all changes and creates a git commit.
 *
 * @param options - Commit options including repo path and message
 * @returns Result with commit hash on success, or error message on failure
 */
export const gitCommit = async ({
  repoPath,
  message,
  authorName,
  authorEmail,
}: GitCommitOptions): Promise<CommitResult> => {
  // Stage all changes
  const addResult = await runProcess({
    command: 'git',
    args: ['add', '-A'],
    cwd: repoPath,
  });

  if (addResult.exitCode !== 0) {
    return {
      success: false,
      errorMessage: addResult.stderr || 'git add failed',
    };
  }

  // Build commit args
  const commitArgs = ['commit', '--no-gpg-sign'];
  if (authorName && authorEmail) {
    commitArgs.push('--author', `${authorName} <${authorEmail}>`);
  }
  commitArgs.push('-m', message);

  // Build environment variables for committer (to match author)
  // This ensures both author and committer show the same name on GitHub
  const env =
    authorName && authorEmail
      ? {
          ...process.env,
          GIT_COMMITTER_NAME: authorName,
          GIT_COMMITTER_EMAIL: authorEmail,
        }
      : undefined;

  // Create commit (--no-gpg-sign to avoid requiring GPG key on target machine)
  const commitResult = await runProcess({
    command: 'git',
    args: commitArgs,
    cwd: repoPath,
    env,
  });

  if (commitResult.exitCode !== 0) {
    return {
      success: false,
      errorMessage: commitResult.stderr || 'git commit failed',
    };
  }

  // Get commit hash
  const revParseResult = await runProcess({
    command: 'git',
    args: ['rev-parse', 'HEAD'],
    cwd: repoPath,
  });

  const commitHash = revParseResult.stdout.trim();

  return { success: true, commitHash };
};

/**
 * Gets list of files changed in the working directory.
 *
 * @param repoPath - Path to the git repository
 * @param pattern - Optional glob pattern to filter results
 * @returns Array of changed file paths
 */
export const gitGetChangedFiles = async (
  repoPath: string,
  pattern?: string
): Promise<string[]> => {
  // Get both staged and unstaged changes
  const result = await runProcess({
    command: 'git',
    args: ['status', '--porcelain'],
    cwd: repoPath,
  });

  if (result.exitCode !== 0) {
    return [];
  }

  // Use trimEnd() to preserve leading spaces on first line (important for porcelain format)
  const lines = result.stdout.trimEnd().split('\n').filter(Boolean);

  // Parse porcelain output - format is "XY filename" where XY is 2-char status
  // Slice first 3 chars (XY + space)
  let files = lines.map((line) => line.slice(3));

  // Apply pattern filter if provided
  if (pattern) {
    files = files.filter((file) =>
      minimatch(file, pattern, { matchBase: true })
    );
  }

  return files;
};
