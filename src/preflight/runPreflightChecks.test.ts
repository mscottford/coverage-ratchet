import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runPreflightChecks } from './runPreflightChecks.js';

const mockCheckClaudeCli = vi.fn();
const mockCheckCoverageRatchetCli = vi.fn();
const mockCheckGitCli = vi.fn();
const mockCheckGitState = vi.fn();
const mockCheckGhCli = vi.fn();
const mockCheckGhAuth = vi.fn();

vi.mock('./checkClaudeCli', () => ({
  checkClaudeCli: () => mockCheckClaudeCli(),
}));

vi.mock('./checkCoverageRatchetCli', () => ({
  checkCoverageRatchetCli: () => mockCheckCoverageRatchetCli(),
}));

vi.mock('./checkGitCli', () => ({
  checkGitCli: () => mockCheckGitCli(),
}));

vi.mock('./checkGitState', () => ({
  checkGitState: (options: unknown) => mockCheckGitState(options),
}));

vi.mock('./checkGhCli', () => ({
  checkGhCli: () => mockCheckGhCli(),
  checkGhAuth: () => mockCheckGhAuth(),
}));

describe('runPreflightChecks', () => {
  const defaultOptions = {
    projectPath: '/path/to/project',
    branchName: 'coverage-ratchet',
    useWorktree: true,
    continueExisting: false,
    createPullRequest: true,
  };

  beforeEach(() => {
    mockCheckClaudeCli.mockReset();
    mockCheckCoverageRatchetCli.mockReset();
    mockCheckGitCli.mockReset();
    mockCheckGitState.mockReset();
    mockCheckGhCli.mockReset();
    mockCheckGhAuth.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when all checks pass', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });

    const result = await runPreflightChecks(defaultOptions);

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should collect all errors and not stop at first failure', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: false,
      errorMessage: 'Claude CLI not found',
    });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: false,
      errorMessage: 'coverage-ratchet CLI not found',
    });
    mockCheckGitCli.mockResolvedValue({
      success: false,
      errorMessage: 'Git not found',
    });
    mockCheckGitState.mockResolvedValue({
      success: false,
      errorMessage: 'Not a git repository',
    });
    mockCheckGhCli.mockResolvedValue({
      success: false,
      errorMessage: 'gh not found',
    });
    mockCheckGhAuth.mockResolvedValue({
      success: false,
      errorMessage: 'not authenticated',
    });

    const result = await runPreflightChecks(defaultOptions);

    expect(result.success).toBe(false);
    expect(result.errors).toHaveLength(6);
    expect(result.errors).toContain('Claude CLI not found');
    expect(result.errors).toContain('coverage-ratchet CLI not found');
    expect(result.errors).toContain('Git not found');
    expect(result.errors).toContain('Not a git repository');
    expect(result.errors).toContain('gh not found');
    expect(result.errors).toContain('not authenticated');
  });

  it('should skip gh checks when createPullRequest is false', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });

    const result = await runPreflightChecks({
      ...defaultOptions,
      createPullRequest: false,
    });

    expect(result.success).toBe(true);
    expect(mockCheckGhCli).not.toHaveBeenCalled();
    expect(mockCheckGhAuth).not.toHaveBeenCalled();
  });

  it('should pass correct options to checkGitState', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });

    await runPreflightChecks(defaultOptions);

    expect(mockCheckGitState).toHaveBeenCalledWith({
      projectPath: '/path/to/project',
      branchName: 'coverage-ratchet',
      useWorktree: true,
      continueExisting: false,
    });
  });

  it('should include check names with errors', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: false,
      errorMessage: 'Claude CLI not found',
    });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });

    const result = await runPreflightChecks(defaultOptions);

    expect(result.success).toBe(false);
    expect(result.checkResults.claudeCli.success).toBe(false);
    expect(result.checkResults.coverageRatchetCli.success).toBe(true);
    expect(result.checkResults.gitCli.success).toBe(true);
    expect(result.checkResults.gitState.success).toBe(true);
  });

  it('should return partial success info in checkResults', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({
      success: false,
      errorMessage: 'Working directory not clean',
    });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });

    const result = await runPreflightChecks(defaultOptions);

    expect(result.success).toBe(false);
    expect(result.checkResults.claudeCli.success).toBe(true);
    expect(result.checkResults.coverageRatchetCli.success).toBe(true);
    expect(result.checkResults.gitCli.success).toBe(true);
    expect(result.checkResults.gitState.success).toBe(false);
    expect(result.checkResults.ghCli?.success).toBe(true);
    expect(result.checkResults.ghAuth?.success).toBe(true);
  });
});
