import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupEnvironment } from './setupEnvironment.js';

const mockCreateWorktree = vi.fn();
const mockGetWorktreePath = vi.fn();
const mockCreateBranch = vi.fn();
const mockCheckoutBranch = vi.fn();
const mockRunBootstrapScript = vi.fn();
const mockIsWorkingDirectoryClean = vi.fn();

vi.mock('~/git/worktree', () => ({
  createWorktree: (options: unknown) => mockCreateWorktree(options),
  getWorktreePath: (repoPath: string, branchName: string) =>
    mockGetWorktreePath(repoPath, branchName),
}));

vi.mock('~/git/branch', () => ({
  createBranch: (options: unknown) => mockCreateBranch(options),
  checkoutBranch: (options: unknown) => mockCheckoutBranch(options),
}));

vi.mock('~/preflight/runBootstrapScript', () => ({
  runBootstrapScript: (options: unknown) => mockRunBootstrapScript(options),
}));

vi.mock('~/git/repository', () => ({
  isWorkingDirectoryClean: (path: string) => mockIsWorkingDirectoryClean(path),
}));

describe('setupEnvironment', () => {
  const defaultOptions = {
    projectPath: '/path/to/project',
    branchName: 'coverage-ratchet',
    useWorktree: true,
    continueExisting: false,
    bootstrapScriptPath: undefined,
  };

  beforeEach(() => {
    mockCreateWorktree.mockReset();
    mockGetWorktreePath.mockReset();
    mockCreateBranch.mockReset();
    mockCheckoutBranch.mockReset();
    mockRunBootstrapScript.mockReset();
    mockIsWorkingDirectoryClean.mockReset();
    mockIsWorkingDirectoryClean.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('new worktree mode', () => {
    it('should create a new worktree and return its path', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: true,
        worktreePath: '/path/to/project/.worktrees/coverage-ratchet',
      });
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      const result = await setupEnvironment(defaultOptions);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.workingDirectory).toBe(
          '/path/to/project/.worktrees/coverage-ratchet'
        );
      }
      expect(mockCreateWorktree).toHaveBeenCalledWith(
        expect.objectContaining({
          repoPath: '/path/to/project',
          branchName: 'coverage-ratchet',
        })
      );
    });

    it('should return error when worktree creation fails', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: false,
        errorMessage: 'Branch already exists',
      });

      const result = await setupEnvironment(defaultOptions);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Branch already exists');
      }
    });
  });

  describe('continue worktree mode', () => {
    it('should find existing worktree and return its path', async () => {
      mockGetWorktreePath.mockResolvedValue(
        '/path/to/project/.worktrees/coverage-ratchet'
      );
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      const result = await setupEnvironment({
        ...defaultOptions,
        continueExisting: true,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.workingDirectory).toBe(
          '/path/to/project/.worktrees/coverage-ratchet'
        );
      }
      expect(mockCreateWorktree).not.toHaveBeenCalled();
    });

    it('should return error when worktree not found', async () => {
      mockGetWorktreePath.mockResolvedValue(null);

      const result = await setupEnvironment({
        ...defaultOptions,
        continueExisting: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Worktree not found');
      }
    });
  });

  describe('new branch mode', () => {
    it('should create branch, checkout, and return project path', async () => {
      mockCreateBranch.mockResolvedValue({ success: true });
      mockCheckoutBranch.mockResolvedValue({ success: true });
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      const result = await setupEnvironment({
        ...defaultOptions,
        useWorktree: false,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.workingDirectory).toBe('/path/to/project');
      }
      expect(mockCreateBranch).toHaveBeenCalledWith(
        expect.objectContaining({
          repoPath: '/path/to/project',
          branchName: 'coverage-ratchet',
        })
      );
      expect(mockCheckoutBranch).toHaveBeenCalledWith(
        expect.objectContaining({
          repoPath: '/path/to/project',
          branchName: 'coverage-ratchet',
        })
      );
    });

    it('should return error when branch creation fails', async () => {
      mockCreateBranch.mockResolvedValue({
        success: false,
        errorMessage: 'Invalid branch name',
      });

      const result = await setupEnvironment({
        ...defaultOptions,
        useWorktree: false,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Invalid branch name');
      }
    });

    it('should return error when checkout fails', async () => {
      mockCreateBranch.mockResolvedValue({ success: true });
      mockCheckoutBranch.mockResolvedValue({
        success: false,
        errorMessage: 'Checkout failed',
      });

      const result = await setupEnvironment({
        ...defaultOptions,
        useWorktree: false,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Checkout failed');
      }
    });
  });

  describe('continue branch mode', () => {
    it('should checkout existing branch and return project path', async () => {
      mockCheckoutBranch.mockResolvedValue({ success: true });
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      const result = await setupEnvironment({
        ...defaultOptions,
        useWorktree: false,
        continueExisting: true,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.workingDirectory).toBe('/path/to/project');
      }
      expect(mockCreateBranch).not.toHaveBeenCalled();
      expect(mockCheckoutBranch).toHaveBeenCalledWith(
        expect.objectContaining({
          repoPath: '/path/to/project',
          branchName: 'coverage-ratchet',
        })
      );
    });

    it('should return error when checkout fails', async () => {
      mockCheckoutBranch.mockResolvedValue({
        success: false,
        errorMessage: 'Branch not found',
      });

      const result = await setupEnvironment({
        ...defaultOptions,
        useWorktree: false,
        continueExisting: true,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Branch not found');
      }
    });
  });

  describe('bootstrap script', () => {
    it('should run bootstrap script after setup', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: true,
        worktreePath: '/path/to/worktree',
      });
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      await setupEnvironment({
        ...defaultOptions,
        bootstrapScriptPath: '/path/to/bootstrap.sh',
      });

      expect(mockRunBootstrapScript).toHaveBeenCalledWith(
        expect.objectContaining({
          bootstrapScriptPath: '/path/to/bootstrap.sh',
          workingDirectory: '/path/to/worktree',
        })
      );
    });

    it('should return error when bootstrap script fails', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: true,
        worktreePath: '/path/to/worktree',
      });
      mockRunBootstrapScript.mockResolvedValue({
        success: false,
        errorMessage: 'Bootstrap failed',
      });

      const result = await setupEnvironment({
        ...defaultOptions,
        bootstrapScriptPath: '/path/to/bootstrap.sh',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Bootstrap failed');
      }
    });

    it('should not run bootstrap script when not provided', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: true,
        worktreePath: '/path/to/worktree',
      });
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      await setupEnvironment(defaultOptions);

      expect(mockRunBootstrapScript).toHaveBeenCalledWith(
        expect.objectContaining({
          bootstrapScriptPath: undefined,
        })
      );
    });

    it('should return error when working directory is dirty after bootstrap', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: true,
        worktreePath: '/path/to/worktree',
      });
      mockRunBootstrapScript.mockResolvedValue({ success: true });
      mockIsWorkingDirectoryClean.mockResolvedValue(false);

      const result = await setupEnvironment({
        ...defaultOptions,
        bootstrapScriptPath: '/path/to/bootstrap.sh',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain(
          'uncommitted changes after running the bootstrap script'
        );
      }
    });

    it('should check working directory cleanliness after bootstrap', async () => {
      mockCreateWorktree.mockResolvedValue({
        success: true,
        worktreePath: '/path/to/worktree',
      });
      mockRunBootstrapScript.mockResolvedValue({ success: true });

      await setupEnvironment({
        ...defaultOptions,
        bootstrapScriptPath: '/path/to/bootstrap.sh',
      });

      expect(mockIsWorkingDirectoryClean).toHaveBeenCalledWith(
        '/path/to/worktree'
      );
    });
  });
});
