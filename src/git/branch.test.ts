import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkoutBranch, createBranch } from './branch.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('createBranch', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create a new branch from current HEAD', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await createBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['branch', 'coverage-ratchet'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should create a branch from a specific base', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await createBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      baseBranch: 'develop',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['branch', 'coverage-ratchet', 'develop'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return error when branch creation fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 128,
      stdout: '',
      stderr: 'fatal: a branch named coverage-ratchet already exists',
    });

    const result = await createBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Failed to create branch');
      expect(result.errorMessage).toContain('already exists');
    }
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('git not found'));

    const result = await createBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('git not found');
    }
  });
});

describe('checkoutBranch', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should checkout an existing branch', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: "Switched to branch 'coverage-ratchet'",
    });

    const result = await checkoutBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['checkout', 'coverage-ratchet'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should create and checkout when createIfNotExists is true', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: "Switched to a new branch 'coverage-ratchet'",
    });

    const result = await checkoutBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
      createIfNotExists: true,
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['checkout', '-b', 'coverage-ratchet'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return error when checkout fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr:
        "error: pathspec 'nonexistent' did not match any file(s) known to git",
    });

    const result = await checkoutBranch({
      repoPath: '/path/to/repo',
      branchName: 'nonexistent',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Failed to checkout branch');
    }
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('git not found'));

    const result = await checkoutBranch({
      repoPath: '/path/to/repo',
      branchName: 'coverage-ratchet',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('git not found');
    }
  });
});
