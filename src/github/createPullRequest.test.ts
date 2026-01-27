import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPullRequest } from './createPullRequest.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('createPullRequest', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create a PR with title and body', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'https://github.com/owner/repo/pull/123\n',
      stderr: '',
    });

    const result = await createPullRequest({
      repoPath: '/path/to/repo',
      title: 'Add tests to improve coverage',
      body: 'This PR adds tests.',
      baseBranch: 'main',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/123');
    }
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'gh',
        args: expect.arrayContaining([
          'pr',
          'create',
          '--title',
          'Add tests to improve coverage',
          '--body',
          'This PR adds tests.',
          '--base',
          'main',
        ]),
        cwd: '/path/to/repo',
      })
    );
  });

  it('should return error when PR creation fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'pull request already exists',
    });

    const result = await createPullRequest({
      repoPath: '/path/to/repo',
      title: 'Test PR',
      body: 'Body',
      baseBranch: 'main',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('already exists');
    }
  });

  it('should handle draft PR option', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'https://github.com/owner/repo/pull/456\n',
      stderr: '',
    });

    await createPullRequest({
      repoPath: '/path/to/repo',
      title: 'Draft PR',
      body: 'WIP',
      baseBranch: 'main',
      draft: true,
    });

    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        args: expect.arrayContaining(['--draft']),
      })
    );
  });

  it('should trim whitespace from PR URL', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '  https://github.com/owner/repo/pull/789  \n',
      stderr: '',
    });

    const result = await createPullRequest({
      repoPath: '/path/to/repo',
      title: 'Test',
      body: 'Body',
      baseBranch: 'main',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.prUrl).toBe('https://github.com/owner/repo/pull/789');
    }
  });
});
