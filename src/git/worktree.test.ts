import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWorktree, getWorktreePath, removeWorktree } from './worktree.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('createWorktree', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create a worktree with a new branch', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await createWorktree({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: [
          'worktree',
          'add',
          '-b',
          'coverage-ratchet',
          '/path/to/worktree',
        ],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should create a worktree on existing branch when createBranch is false', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await createWorktree({
      repoPath: '/path/to/repo',
      branchName: 'existing-branch',
      worktreePath: '/path/to/worktree',
      createBranch: false,
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['worktree', 'add', '/path/to/worktree', 'existing-branch'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return error when git worktree add fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 128,
      stdout: '',
      stderr: 'fatal: already exists',
    });

    const result = await createWorktree({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Failed to create worktree');
    }
  });

  it('should include stderr in error message', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'branch already exists',
    });

    const result = await createWorktree({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('branch already exists');
    }
  });

  it('should return worktree path on success', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await createWorktree({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      worktreePath: '/custom/worktree/path',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.worktreePath).toBe('/custom/worktree/path');
    }
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('spawn failed'));

    const result = await createWorktree({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('spawn failed');
    }
  });
});

describe('getWorktreePath', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return worktree path for existing branch', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: `worktree /path/to/repo
HEAD abc123
branch refs/heads/main

worktree /path/to/worktree
HEAD def456
branch refs/heads/coverage-ratchet
`,
      stderr: '',
    });

    const result = await getWorktreePath('/path/to/repo', 'coverage-ratchet');

    expect(result).toBe('/path/to/worktree');
  });

  it('should return null when branch has no worktree', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: `worktree /path/to/repo
HEAD abc123
branch refs/heads/main
`,
      stderr: '',
    });

    const result = await getWorktreePath('/path/to/repo', 'nonexistent-branch');

    expect(result).toBeNull();
  });

  it('should return null when git command fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'error',
    });

    const result = await getWorktreePath('/path/to/repo', 'coverage-ratchet');

    expect(result).toBeNull();
  });

  it('should return null when process throws', async () => {
    mockRunProcess.mockRejectedValue(new Error('git not found'));

    const result = await getWorktreePath('/path/to/repo', 'coverage-ratchet');

    expect(result).toBeNull();
  });
});

describe('removeWorktree', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should remove worktree successfully', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await removeWorktree({
      repoPath: '/path/to/repo',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['worktree', 'remove', '/path/to/worktree'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should force remove when force option is true', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await removeWorktree({
      repoPath: '/path/to/repo',
      worktreePath: '/path/to/worktree',
      force: true,
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['worktree', 'remove', '--force', '/path/to/worktree'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return error when removal fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'worktree has uncommitted changes',
    });

    const result = await removeWorktree({
      repoPath: '/path/to/repo',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Failed to remove worktree');
      expect(result.errorMessage).toContain('uncommitted changes');
    }
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('git not found'));

    const result = await removeWorktree({
      repoPath: '/path/to/repo',
      worktreePath: '/path/to/worktree',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('git not found');
    }
  });
});
