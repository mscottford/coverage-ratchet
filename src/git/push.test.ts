import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gitPush } from './push.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('gitPush', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should push current branch with upstream', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await gitPush({
      repoPath: '/path/to/repo',
      branchName: 'feature-branch',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['push', '-u', 'origin', 'feature-branch'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return error when push fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'Permission denied',
    });

    const result = await gitPush({
      repoPath: '/path/to/repo',
      branchName: 'feature-branch',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Permission denied');
    }
  });

  it('should use custom remote when provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    await gitPush({
      repoPath: '/path/to/repo',
      branchName: 'feature-branch',
      remote: 'upstream',
    });

    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        args: ['push', '-u', 'upstream', 'feature-branch'],
      })
    );
  });

  it('should handle non-fast-forward rejection', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'Updates were rejected because the remote contains work',
    });

    const result = await gitPush({
      repoPath: '/path/to/repo',
      branchName: 'feature-branch',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('rejected');
    }
  });
});
