import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkGitState } from './checkGitState.js';

const mockIsGitRepository = vi.fn();
const mockIsWorkingDirectoryClean = vi.fn();
const mockBranchExists = vi.fn();
const mockWorktreeExists = vi.fn();

vi.mock('~/git/repository', () => ({
  isGitRepository: () => mockIsGitRepository(),
  isWorkingDirectoryClean: () => mockIsWorkingDirectoryClean(),
  branchExists: (_path: string, _branch: string) => mockBranchExists(),
  worktreeExists: (_path: string, _branch: string) => mockWorktreeExists(),
}));

describe('checkGitState', () => {
  beforeEach(() => {
    mockIsGitRepository.mockReset();
    mockIsWorkingDirectoryClean.mockReset();
    mockBranchExists.mockReset();
    mockWorktreeExists.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('basic validations', () => {
    it('should return error when project is not a git repository', async () => {
      mockIsGitRepository.mockResolvedValue(false);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: true,
        continueExisting: false,
      });

      expect(result).toBeFailureContaining('not a Git repository');
    });

    it('should return error when working directory is not clean', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(false);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: true,
        continueExisting: false,
      });

      expect(result).toBeFailureContaining('uncommitted changes');
    });
  });

  describe('new run (continueExisting: false)', () => {
    it('should return error when branch already exists in branch mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockBranchExists.mockResolvedValue(true);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: false,
        continueExisting: false,
      });

      expect(result).toBeFailureContaining(
        'Branch "coverage-ratchet" already exists'
      );
    });

    it('should return error when worktree already exists in worktree mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockWorktreeExists.mockResolvedValue(true);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: true,
        continueExisting: false,
      });

      expect(result).toBeFailureContaining(
        'Worktree for branch "coverage-ratchet" already exists'
      );
    });

    it('should return success when branch does not exist in branch mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockBranchExists.mockResolvedValue(false);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: false,
        continueExisting: false,
      });

      expect(result).toBeSuccess();
    });

    it('should return success when worktree does not exist in worktree mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockWorktreeExists.mockResolvedValue(false);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: true,
        continueExisting: false,
      });

      expect(result).toBeSuccess();
    });
  });

  describe('continue run (continueExisting: true)', () => {
    it('should return error when branch does not exist in branch mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockBranchExists.mockResolvedValue(false);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: false,
        continueExisting: true,
      });

      expect(result).toBeFailureContaining(
        'Branch "coverage-ratchet" does not exist'
      );
    });

    it('should return error when worktree does not exist in worktree mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockWorktreeExists.mockResolvedValue(false);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: true,
        continueExisting: true,
      });

      expect(result).toBeFailureContaining(
        'Worktree for branch "coverage-ratchet" does not exist'
      );
    });

    it('should return success when branch exists in branch mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockBranchExists.mockResolvedValue(true);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: false,
        continueExisting: true,
      });

      expect(result).toBeSuccess();
    });

    it('should return success when worktree exists in worktree mode', async () => {
      mockIsGitRepository.mockResolvedValue(true);
      mockIsWorkingDirectoryClean.mockResolvedValue(true);
      mockWorktreeExists.mockResolvedValue(true);

      const result = await checkGitState({
        projectPath: '/path/to/project',
        branchName: 'coverage-ratchet',
        useWorktree: true,
        continueExisting: true,
      });

      expect(result).toBeSuccess();
    });
  });
});
