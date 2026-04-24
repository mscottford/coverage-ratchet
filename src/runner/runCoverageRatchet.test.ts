import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectOptions } from '~/types/ProjectOptions';
import { runCoverageRatchet } from './runCoverageRatchet';

const mockRunPreflightChecks = vi.fn();
const mockSetupEnvironment = vi.fn();
const mockRunImprovementLoop = vi.fn();
const mockGitPush = vi.fn();
const mockCreatePullRequest = vi.fn();
const mockGeneratePrDescription = vi.fn();
const mockGenerateRunSummary = vi.fn();

vi.mock('~/preflight/runPreflightChecks', () => ({
  runPreflightChecks: (options: unknown) => mockRunPreflightChecks(options),
}));

vi.mock('~/setup/setupEnvironment', () => ({
  setupEnvironment: (options: unknown) => mockSetupEnvironment(options),
}));

vi.mock('~/loop', () => ({
  runImprovementLoop: (options: unknown) => mockRunImprovementLoop(options),
}));

vi.mock('~/git', () => ({
  gitPush: (options: unknown) => mockGitPush(options),
}));

vi.mock('~/github', () => ({
  createPullRequest: (options: unknown) => mockCreatePullRequest(options),
}));

vi.mock('~/output', () => ({
  generatePrDescription: (options: unknown) =>
    mockGeneratePrDescription(options),
  generateRunSummary: (options: unknown) => mockGenerateRunSummary(options),
}));

const defaultProjectOptions: ProjectOptions = {
  projectPath: '/path/to/project',
  testScriptPath: '/path/to/test.sh',
  coverageResultsFilePath: '/path/to/coverage/lcov.info',
  coverageThreshold: 80,
  testFilePattern: '**/*.test.ts',
  useWorktree: true,
  branchName: 'coverage-improvements',
  continueExisting: false,
  failureThreshold: 3,
  testTimeoutMinutes: 5,
  claudeTimeoutMinutes: 20,
  createPullRequest: false,
  baseBranch: 'main',
  commitAuthorName: 'Coverage Ratchet',
  commitAuthorEmail: 'coverage-ratchet@users.noreply.github.com',
};

describe('runCoverageRatchet', () => {
  beforeEach(() => {
    mockRunPreflightChecks.mockReset();
    mockSetupEnvironment.mockReset();
    mockRunImprovementLoop.mockReset();
    mockGitPush.mockReset();
    mockCreatePullRequest.mockReset();
    mockGeneratePrDescription.mockReset();
    mockGenerateRunSummary.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('preflight checks', () => {
    it('should return failure when preflight checks fail', async () => {
      mockRunPreflightChecks.mockResolvedValue({
        success: false,
        errors: ['Claude CLI not found', 'Git not installed'],
      });

      const result = await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(result.success).toBe(false);
      expect(result.summary).toContain('Preflight checks failed');
      expect(result.summary).toContain('Claude CLI not found');
      expect(result.summary).toContain('Git not installed');
      expect(result.errorMessage).toContain('Claude CLI not found');
      expect(mockSetupEnvironment).not.toHaveBeenCalled();
    });

    it('should pass correct options to preflight checks', async () => {
      mockRunPreflightChecks.mockResolvedValue({
        success: false,
        errors: ['Error'],
      });

      await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(mockRunPreflightChecks).toHaveBeenCalledWith(
        expect.objectContaining({
          projectPath: '/path/to/project',
          branchName: 'coverage-improvements',
          continueExisting: false,
          useWorktree: true,
          createPullRequest: false,
        })
      );
    });
  });

  describe('environment setup', () => {
    beforeEach(() => {
      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
    });

    it('should return failure when environment setup fails', async () => {
      mockSetupEnvironment.mockResolvedValue({
        success: false,
        errorMessage: 'Could not create worktree',
      });

      const result = await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(result.success).toBe(false);
      expect(result.summary).toContain('Environment setup failed');
      expect(result.summary).toContain('Could not create worktree');
      expect(result.errorMessage).toBe('Could not create worktree');
      expect(mockRunImprovementLoop).not.toHaveBeenCalled();
    });

    it('should pass correct options to setup environment', async () => {
      mockSetupEnvironment.mockResolvedValue({
        success: false,
        errorMessage: 'Failed',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          bootstrapScriptPath: '/path/to/bootstrap.sh',
        },
      });

      expect(mockSetupEnvironment).toHaveBeenCalledWith(
        expect.objectContaining({
          projectPath: '/path/to/project',
          branchName: 'coverage-improvements',
          useWorktree: true,
          continueExisting: false,
          bootstrapScriptPath: '/path/to/bootstrap.sh',
        })
      );
    });
  });

  describe('improvement loop', () => {
    beforeEach(() => {
      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
      mockSetupEnvironment.mockResolvedValue({
        success: true,
        workingDirectory: '/path/to/worktree',
      });
      mockGenerateRunSummary.mockReturnValue('Run summary text');
    });

    it('should run improvement loop after successful setup', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 3,
        commits: [],
        terminationReason: 'threshold_met',
      });

      await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(mockRunImprovementLoop).toHaveBeenCalledWith(
        expect.objectContaining({
          workingDirectory: '/path/to/worktree',
          testScriptPath: '/path/to/test.sh',
          coverageReportPath: '/path/to/coverage/lcov.info',
          coverageThreshold: 80,
          failureThreshold: 3,
          testFilePattern: '**/*.test.ts',
          testTimeoutMinutes: 5,
          claudeTimeoutMinutes: 20,
          commitAuthorName: 'Coverage Ratchet',
          commitAuthorEmail: 'coverage-ratchet@users.noreply.github.com',
        })
      );
    });

    it('should pass allowedTools to improvement loop', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 1,
        commits: [],
        terminationReason: 'threshold_met',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          allowedTools: ['Read', 'Write'],
        },
      });

      expect(mockRunImprovementLoop).toHaveBeenCalledWith(
        expect.objectContaining({
          allowedTools: ['Read', 'Write'],
        })
      );
    });

    it('should pass additionalAllowedTools to improvement loop', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 1,
        commits: [],
        terminationReason: 'threshold_met',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          additionalAllowedTools: ['Bash(make test*)'],
        },
      });

      expect(mockRunImprovementLoop).toHaveBeenCalledWith(
        expect.objectContaining({
          additionalAllowedTools: ['Bash(make test*)'],
        })
      );
    });

    it('should return loop result in output', async () => {
      const loopResult = {
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 3,
        commits: [{ hash: 'abc123', message: 'Add tests', coverageAfter: 85 }],
        terminationReason: 'threshold_met' as const,
      };
      mockRunImprovementLoop.mockResolvedValue(loopResult);

      const result = await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(result.success).toBe(true);
      expect(result.loopResult).toEqual(loopResult);
    });

    it('should not push or create PR when loop has no commits', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 85,
        totalIterations: 1,
        commits: [],
        terminationReason: 'threshold_met',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      expect(mockGitPush).not.toHaveBeenCalled();
      expect(mockCreatePullRequest).not.toHaveBeenCalled();
    });

    it('should not push or create PR when loop fails', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: false,
        finalCoverage: 70,
        startingCoverage: 70,
        totalIterations: 3,
        commits: [{ hash: 'abc', message: 'test', coverageAfter: 70 }],
        terminationReason: 'failure_threshold_reached',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      expect(mockGitPush).not.toHaveBeenCalled();
      expect(mockCreatePullRequest).not.toHaveBeenCalled();
    });
  });

  describe('git push and PR creation', () => {
    beforeEach(() => {
      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
      mockSetupEnvironment.mockResolvedValue({
        success: true,
        workingDirectory: '/path/to/worktree',
      });
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 3,
        commits: [
          {
            hash: 'abc123',
            message: 'Add tests for module A',
            coverageAfter: 75,
          },
          {
            hash: 'def456',
            message: 'Add tests for module B',
            coverageAfter: 85,
          },
        ],
        terminationReason: 'threshold_met',
      });
      mockGenerateRunSummary.mockReturnValue('Run summary text');
    });

    it('should not push when createPullRequest is false', async () => {
      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: false,
        },
      });

      expect(mockGitPush).not.toHaveBeenCalled();
      expect(mockCreatePullRequest).not.toHaveBeenCalled();
    });

    it('should push and create PR when createPullRequest is true', async () => {
      mockGitPush.mockResolvedValue({ success: true });
      mockGeneratePrDescription.mockReturnValue('PR description');
      mockCreatePullRequest.mockResolvedValue({
        success: true,
        prUrl: 'https://github.com/org/repo/pull/123',
      });

      const result = await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      expect(mockGitPush).toHaveBeenCalledWith({
        repoPath: '/path/to/worktree',
        branchName: 'coverage-improvements',
      });
      expect(mockCreatePullRequest).toHaveBeenCalledWith({
        repoPath: '/path/to/worktree',
        title: 'Improve test coverage from 70% to 85%',
        body: 'PR description',
        baseBranch: 'main',
      });
      expect(result.prUrl).toBe('https://github.com/org/repo/pull/123');
    });

    it('should not create PR when push fails', async () => {
      mockGitPush.mockResolvedValue({
        success: false,
        errorMessage: 'Push failed',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      expect(mockGitPush).toHaveBeenCalled();
      expect(mockCreatePullRequest).not.toHaveBeenCalled();
    });

    it('should handle PR creation failure gracefully', async () => {
      mockGitPush.mockResolvedValue({ success: true });
      mockGeneratePrDescription.mockReturnValue('PR description');
      mockCreatePullRequest.mockResolvedValue({
        success: false,
        errorMessage: 'PR creation failed',
      });

      const result = await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      // Should still complete successfully even if PR creation fails
      expect(result.success).toBe(true);
      expect(result.prUrl).toBeUndefined();
    });

    it('should pass coverage info to PR description generator', async () => {
      mockGitPush.mockResolvedValue({ success: true });
      mockGeneratePrDescription.mockReturnValue('PR description');
      mockCreatePullRequest.mockResolvedValue({
        success: true,
        prUrl: 'https://github.com/org/repo/pull/123',
      });

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      expect(mockGeneratePrDescription).toHaveBeenCalledWith({
        startingCoverage: 70,
        finalCoverage: 85,
        commits: [
          {
            hash: 'abc123',
            message: 'Add tests for module A',
            coverageAfter: 75,
          },
          {
            hash: 'def456',
            message: 'Add tests for module B',
            coverageAfter: 85,
          },
        ],
      });
    });
  });

  describe('summary generation', () => {
    beforeEach(() => {
      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
      mockSetupEnvironment.mockResolvedValue({
        success: true,
        workingDirectory: '/path/to/worktree',
      });
    });

    it('should generate summary for successful run', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 3,
        commits: [{ hash: 'abc', message: 'test', coverageAfter: 85 }],
        terminationReason: 'threshold_met',
      });
      mockGenerateRunSummary.mockReturnValue('Success summary');

      const result = await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(mockGenerateRunSummary).toHaveBeenCalledWith({
        startingCoverage: 70,
        finalCoverage: 85,
        commits: [{ hash: 'abc', message: 'test', coverageAfter: 85 }],
        success: true,
        terminationReason: 'threshold_met',
        prUrl: undefined,
      });
      expect(result.summary).toBe('Success summary');
    });

    it('should include PR URL in summary when available', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 1,
        commits: [{ hash: 'abc', message: 'test', coverageAfter: 85 }],
        terminationReason: 'threshold_met',
      });
      mockGitPush.mockResolvedValue({ success: true });
      mockGeneratePrDescription.mockReturnValue('PR description');
      mockCreatePullRequest.mockResolvedValue({
        success: true,
        prUrl: 'https://github.com/org/repo/pull/123',
      });
      mockGenerateRunSummary.mockReturnValue('Summary with PR');

      await runCoverageRatchet({
        projectOptions: {
          ...defaultProjectOptions,
          createPullRequest: true,
        },
      });

      expect(mockGenerateRunSummary).toHaveBeenCalledWith(
        expect.objectContaining({
          prUrl: 'https://github.com/org/repo/pull/123',
        })
      );
    });

    it('should generate summary for failed run', async () => {
      mockRunImprovementLoop.mockResolvedValue({
        success: false,
        finalCoverage: 72,
        startingCoverage: 70,
        totalIterations: 5,
        commits: [],
        terminationReason: 'failure_threshold_reached',
      });
      mockGenerateRunSummary.mockReturnValue('Failed summary');

      const result = await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
      });

      expect(mockGenerateRunSummary).toHaveBeenCalledWith({
        startingCoverage: 70,
        finalCoverage: 72,
        commits: [],
        success: false,
        terminationReason: 'failure_threshold_reached',
        prUrl: undefined,
      });
      expect(result.summary).toBe('Failed summary');
      expect(result.success).toBe(false);
    });
  });

  describe('TaskLogFactory integration', () => {
    it('should pass createTaskLog to preflight checks', async () => {
      const mockCreateTaskLog = vi.fn().mockReturnValue({
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      });

      mockRunPreflightChecks.mockResolvedValue({
        success: false,
        errors: ['Error'],
      });

      await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockCreateTaskLog).toHaveBeenCalledWith({
        title: 'Preflight checks',
        retainLog: true,
      });
      expect(mockRunPreflightChecks).toHaveBeenCalledWith(
        expect.objectContaining({
          taskLog: expect.any(Object),
        })
      );
    });

    it('should pass createTaskLog to setup environment', async () => {
      const mockCreateTaskLog = vi.fn().mockReturnValue({
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      });

      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
      mockSetupEnvironment.mockResolvedValue({
        success: false,
        errorMessage: 'Failed',
      });

      await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockCreateTaskLog).toHaveBeenCalledWith({
        title: 'Environment setup',
        retainLog: true,
      });
      expect(mockSetupEnvironment).toHaveBeenCalledWith(
        expect.objectContaining({
          taskLog: expect.any(Object),
        })
      );
    });

    it('should pass createTaskLog to improvement loop', async () => {
      const mockCreateTaskLog = vi.fn().mockReturnValue({
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      });

      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
      mockSetupEnvironment.mockResolvedValue({
        success: true,
        workingDirectory: '/path/to/worktree',
      });
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 1,
        commits: [],
        terminationReason: 'threshold_met',
      });
      mockGenerateRunSummary.mockReturnValue('Summary');

      await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockRunImprovementLoop).toHaveBeenCalledWith(
        expect.objectContaining({
          createTaskLog: mockCreateTaskLog,
        })
      );
    });
  });

  describe('Logger integration', () => {
    it('should pass logger to improvement loop', async () => {
      const mockLogger = {
        info: vi.fn(),
        success: vi.fn(),
        step: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        message: vi.fn(),
      };

      mockRunPreflightChecks.mockResolvedValue({
        success: true,
        errors: [],
        checkResults: {},
      });
      mockSetupEnvironment.mockResolvedValue({
        success: true,
        workingDirectory: '/path/to/worktree',
      });
      mockRunImprovementLoop.mockResolvedValue({
        success: true,
        finalCoverage: 85,
        startingCoverage: 70,
        totalIterations: 1,
        commits: [],
        terminationReason: 'threshold_met',
      });
      mockGenerateRunSummary.mockReturnValue('Summary');

      await runCoverageRatchet({
        projectOptions: defaultProjectOptions,
        logger: mockLogger,
      });

      expect(mockRunImprovementLoop).toHaveBeenCalledWith(
        expect.objectContaining({
          logger: mockLogger,
        })
      );
    });
  });
});
