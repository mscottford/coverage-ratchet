import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runPreflightChecks } from './runPreflightChecks';

const mockCheckClaudeCli = vi.fn();
const mockCheckClaudeSetup = vi.fn();
const mockCheckCoverageRatchetCli = vi.fn();
const mockCheckGitCli = vi.fn();
const mockCheckGitState = vi.fn();
const mockCheckGhCli = vi.fn();
const mockCheckGhAuth = vi.fn();
const mockCheckTestingGuidelines = vi.fn();

vi.mock('./checkClaudeCli', () => ({
  checkClaudeCli: () => mockCheckClaudeCli(),
}));

vi.mock('./checkClaudeSetup', () => ({
  checkClaudeSetup: (workingDirectory: string) =>
    mockCheckClaudeSetup(workingDirectory),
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

vi.mock('./checkTestingGuidelines', () => ({
  checkTestingGuidelines: (options: unknown) =>
    mockCheckTestingGuidelines(options),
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
    mockCheckClaudeSetup.mockReset();
    mockCheckCoverageRatchetCli.mockReset();
    mockCheckGitCli.mockReset();
    mockCheckGitState.mockReset();
    mockCheckGhCli.mockReset();
    mockCheckGhAuth.mockReset();
    mockCheckTestingGuidelines.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when all checks pass', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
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
    mockCheckClaudeSetup.mockResolvedValue({
      success: false,
      errorMessage: 'Claude setup failed',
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
    expect(result.errors).toHaveLength(7);
    expect(result.errors).toContain('Claude CLI not found');
    expect(result.errors).toContain('Claude setup failed');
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
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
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
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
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
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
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
    expect(result.checkResults.claudeSetup.success).toBe(true);
    expect(result.checkResults.coverageRatchetCli.success).toBe(true);
    expect(result.checkResults.gitCli.success).toBe(true);
    expect(result.checkResults.gitState.success).toBe(true);
  });

  it('should return partial success info in checkResults', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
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
    expect(result.checkResults.claudeSetup.success).toBe(true);
    expect(result.checkResults.coverageRatchetCli.success).toBe(true);
    expect(result.checkResults.gitCli.success).toBe(true);
    expect(result.checkResults.gitState.success).toBe(false);
    expect(result.checkResults.ghCli?.success).toBe(true);
    expect(result.checkResults.ghAuth?.success).toBe(true);
  });

  it('should skip testing guidelines check when path is not provided', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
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
    expect(mockCheckTestingGuidelines).not.toHaveBeenCalled();
    expect(result.checkResults.testingGuidelines).toBeUndefined();
  });

  it('should run testing guidelines check when path is provided and return success', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });
    mockCheckTestingGuidelines.mockReturnValue({
      success: true,
      content: '# Guidelines',
    });

    const result = await runPreflightChecks({
      ...defaultOptions,
      testingGuidelinesPath: '/path/to/guidelines.md',
    });

    expect(result.success).toBe(true);
    expect(mockCheckTestingGuidelines).toHaveBeenCalledWith({
      testingGuidelinesPath: '/path/to/guidelines.md',
    });
    expect(result.checkResults.testingGuidelines).toEqual({
      success: true,
      content: '# Guidelines',
    });
  });

  it('should fail when testing guidelines file is not readable', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });
    mockCheckTestingGuidelines.mockReturnValue({
      success: false,
      errorMessage: 'Testing guidelines file not found: /path/to/guidelines.md',
    });

    const result = await runPreflightChecks({
      ...defaultOptions,
      testingGuidelinesPath: '/path/to/guidelines.md',
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Testing guidelines file not found: /path/to/guidelines.md'
    );
    expect(result.checkResults.testingGuidelines?.success).toBe(false);
  });

  it('should pass project path to checkClaudeSetup', async () => {
    mockCheckClaudeCli.mockResolvedValue({
      success: true,
      version: 'claude 1.0.0',
    });
    mockCheckClaudeSetup.mockResolvedValue({ success: true });
    mockCheckCoverageRatchetCli.mockResolvedValue({
      success: true,
      version: '1.0.0',
    });
    mockCheckGitCli.mockResolvedValue({ success: true, version: 'git 2.43.0' });
    mockCheckGitState.mockResolvedValue({ success: true });
    mockCheckGhCli.mockResolvedValue({ success: true, version: 'gh 2.40.0' });
    mockCheckGhAuth.mockResolvedValue({ success: true });

    await runPreflightChecks(defaultOptions);

    expect(mockCheckClaudeSetup).toHaveBeenCalledWith('/path/to/project');
  });
});
