import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  branchExists,
  getCurrentBranch,
  isGitRepository,
  isWorkingDirectoryClean,
  worktreeExists,
} from './repository.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('isGitRepository', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return true when directory is a git repository', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'true',
      stderr: '',
    });

    const result = await isGitRepository('/path/to/repo');

    expect(result).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['rev-parse', '--is-inside-work-tree'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return false when directory is not a git repository', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 128,
      stdout: '',
      stderr: 'fatal: not a git repository',
    });

    const result = await isGitRepository('/not/a/repo');

    expect(result).toBe(false);
  });

  it('should return false when git command fails', async () => {
    mockRunProcess.mockRejectedValue(new Error('git not found'));

    const result = await isGitRepository('/some/path');

    expect(result).toBe(false);
  });
});

describe('isWorkingDirectoryClean', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return true when working directory is clean', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await isWorkingDirectoryClean('/path/to/repo');

    expect(result).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['status', '--porcelain'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return false when there are uncommitted changes', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: ' M modified-file.ts\n?? untracked-file.ts',
      stderr: '',
    });

    const result = await isWorkingDirectoryClean('/path/to/repo');

    expect(result).toBe(false);
  });

  it('should return false when git command fails', async () => {
    mockRunProcess.mockRejectedValue(new Error('git error'));

    const result = await isWorkingDirectoryClean('/path/to/repo');

    expect(result).toBe(false);
  });
});

describe('branchExists', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return true when branch exists', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'abc123',
      stderr: '',
    });

    const result = await branchExists('/path/to/repo', 'my-branch');

    expect(result).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['rev-parse', '--verify', 'refs/heads/my-branch'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return false when branch does not exist', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 128,
      stdout: '',
      stderr: 'fatal: Needed a single revision',
    });

    const result = await branchExists('/path/to/repo', 'nonexistent-branch');

    expect(result).toBe(false);
  });

  it('should return false when git command fails', async () => {
    mockRunProcess.mockRejectedValue(new Error('git error'));

    const result = await branchExists('/path/to/repo', 'some-branch');

    expect(result).toBe(false);
  });
});

describe('worktreeExists', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return true when worktree exists for branch', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout:
        'worktree /path/to/repo\nHEAD abc123\nbranch refs/heads/main\n\nworktree /path/to/worktree\nHEAD def456\nbranch refs/heads/my-branch\n',
      stderr: '',
    });

    const result = await worktreeExists('/path/to/repo', 'my-branch');

    expect(result).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['worktree', 'list', '--porcelain'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return false when no worktree exists for branch', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'worktree /path/to/repo\nHEAD abc123\nbranch refs/heads/main\n',
      stderr: '',
    });

    const result = await worktreeExists('/path/to/repo', 'other-branch');

    expect(result).toBe(false);
  });

  it('should return false when git command fails', async () => {
    mockRunProcess.mockRejectedValue(new Error('git error'));

    const result = await worktreeExists('/path/to/repo', 'some-branch');

    expect(result).toBe(false);
  });
});

describe('getCurrentBranch', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return current branch name', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'main\n',
      stderr: '',
    });

    const result = await getCurrentBranch('/path/to/repo');

    expect(result).toBe('main');
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['rev-parse', '--abbrev-ref', 'HEAD'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return null when in detached HEAD state', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'HEAD\n',
      stderr: '',
    });

    const result = await getCurrentBranch('/path/to/repo');

    expect(result).toBeNull();
  });

  it('should return null when git command fails', async () => {
    mockRunProcess.mockRejectedValue(new Error('git error'));

    const result = await getCurrentBranch('/path/to/repo');

    expect(result).toBeNull();
  });
});
