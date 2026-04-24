import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runImprovementLoop } from './runImprovementLoop';
import type { LoopOptions } from './types';

const mockRunIteration = vi.fn();
const mockRunTestScript = vi.fn();
const mockReadFile = vi.fn();
const mockParseLcovReport = vi.fn();

vi.mock('./runIteration', () => ({
  runIteration: (options: unknown) => mockRunIteration(options),
}));

vi.mock('~/preflight/runTestScript', () => ({
  runTestScript: (options: unknown) => mockRunTestScript(options),
}));

vi.mock('node:fs/promises', () => ({
  readFile: (path: unknown, encoding: unknown) => mockReadFile(path, encoding),
}));

vi.mock('~/coverage', () => ({
  parseLcovReport: (content: unknown) => mockParseLcovReport(content),
}));

const defaultOptions: LoopOptions = {
  workingDirectory: '/path/to/worktree',
  testScriptPath: '/path/to/worktree/test.sh',
  coverageReportPath: '/path/to/worktree/coverage/lcov.info',
  coverageThreshold: 80,
  failureThreshold: 3,
  testFilePattern: '**/*.test.ts',
  testTimeoutMinutes: 5,
  claudeTimeoutMinutes: 20,
  commitAuthorName: 'Coverage Ratchet',
  commitAuthorEmail: 'coverage-ratchet@users.noreply.github.com',
};

describe('runImprovementLoop', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    // Default: test script succeeds, coverage at 50%
    mockRunTestScript.mockResolvedValue({ success: true });
    mockReadFile.mockResolvedValue('lcov content');
    mockParseLcovReport.mockReturnValue({
      files: [],
      summary: {
        totalLinesFound: 100,
        totalLinesHit: 50,
        lineCoveragePercent: 50,
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should terminate when coverage threshold is met', async () => {
    mockRunIteration.mockResolvedValue({
      outcome: 'threshold_met',
      coverage: 85,
    });

    const result = await runImprovementLoop(defaultOptions);

    expect(result.terminationReason).toBe('threshold_met');
    expect(result.success).toBe(true);
    expect(result.finalCoverage).toBe(85);
  });

  it('should continue iterating until threshold is met', async () => {
    mockRunIteration
      .mockResolvedValueOnce({
        outcome: 'success',
        coverageAfter: 60,
        commitHash: 'abc123',
      })
      .mockResolvedValueOnce({
        outcome: 'success',
        coverageAfter: 70,
        commitHash: 'def456',
      })
      .mockResolvedValueOnce({
        outcome: 'threshold_met',
        coverage: 85,
      });

    const result = await runImprovementLoop(defaultOptions);

    expect(mockRunIteration).toHaveBeenCalledTimes(3);
    expect(result.terminationReason).toBe('threshold_met');
    expect(result.commits).toHaveLength(2);
    expect(result.totalIterations).toBe(3);
  });

  it('should stop when failure threshold is reached', async () => {
    mockRunIteration.mockResolvedValue({
      outcome: 'test_failure',
      errorMessage: 'Tests failed',
    });

    const result = await runImprovementLoop({
      ...defaultOptions,
      failureThreshold: 3,
    });

    expect(mockRunIteration).toHaveBeenCalledTimes(3);
    expect(result.terminationReason).toBe('failure_threshold_reached');
    expect(result.success).toBe(false);
  });

  it('should reset failure count on successful iteration', async () => {
    mockRunIteration
      .mockResolvedValueOnce({
        outcome: 'test_failure',
        errorMessage: 'Tests failed',
      })
      .mockResolvedValueOnce({
        outcome: 'test_failure',
        errorMessage: 'Tests failed again',
      })
      .mockResolvedValueOnce({
        outcome: 'success',
        coverageAfter: 60,
        commitHash: 'abc123',
      })
      .mockResolvedValueOnce({
        outcome: 'test_failure',
        errorMessage: 'Tests failed',
      })
      .mockResolvedValueOnce({
        outcome: 'threshold_met',
        coverage: 85,
      });

    const result = await runImprovementLoop({
      ...defaultOptions,
      failureThreshold: 3,
    });

    // Should run 5 iterations: 2 failures, 1 success (reset), 1 failure, threshold met
    expect(mockRunIteration).toHaveBeenCalledTimes(5);
    expect(result.terminationReason).toBe('threshold_met');
    expect(result.success).toBe(true);
  });

  it('should track commits made during the loop', async () => {
    mockRunIteration
      .mockResolvedValueOnce({
        outcome: 'success',
        coverageAfter: 60,
        commitHash: 'commit1',
      })
      .mockResolvedValueOnce({
        outcome: 'success',
        coverageAfter: 70,
        commitHash: 'commit2',
      })
      .mockResolvedValueOnce({
        outcome: 'threshold_met',
        coverage: 85,
      });

    const result = await runImprovementLoop(defaultOptions);

    expect(result.commits).toHaveLength(2);
    expect(result.commits[0].hash).toBe('commit1');
    expect(result.commits[1].hash).toBe('commit2');
  });

  it('should return starting and final coverage', async () => {
    mockRunIteration.mockResolvedValue({
      outcome: 'threshold_met',
      coverage: 85,
    });

    const result = await runImprovementLoop(defaultOptions);

    expect(result.startingCoverage).toBe(50);
    expect(result.finalCoverage).toBe(85);
  });

  it('should handle no improvement termination', async () => {
    mockRunIteration
      .mockResolvedValueOnce({
        outcome: 'error',
        errorMessage: 'No improvement',
      })
      .mockResolvedValueOnce({
        outcome: 'error',
        errorMessage: 'No improvement',
      })
      .mockResolvedValueOnce({
        outcome: 'error',
        errorMessage: 'No improvement',
      });

    const result = await runImprovementLoop({
      ...defaultOptions,
      failureThreshold: 3,
    });

    expect(result.terminationReason).toBe('failure_threshold_reached');
    expect(result.success).toBe(false);
  });

  it('should handle claude failures like regular failures', async () => {
    mockRunIteration
      .mockResolvedValueOnce({
        outcome: 'claude_failure',
        errorMessage: 'Claude failed',
      })
      .mockResolvedValueOnce({
        outcome: 'claude_failure',
        errorMessage: 'Claude failed again',
      })
      .mockResolvedValueOnce({
        outcome: 'claude_failure',
        errorMessage: 'Claude failed once more',
      });

    const result = await runImprovementLoop({
      ...defaultOptions,
      failureThreshold: 3,
    });

    expect(result.terminationReason).toBe('failure_threshold_reached');
  });

  it('should return error when initial test run fails', async () => {
    mockRunTestScript.mockResolvedValue({
      success: false,
      errorMessage: 'Initial tests failed: syntax error in test file',
    });

    const result = await runImprovementLoop(defaultOptions);

    expect(result.success).toBe(false);
    expect(result.terminationReason).toBe('error');
    expect(result.errorMessage).toContain('Initial test run failed');
    expect(result.errorMessage).toContain('syntax error');
    expect(result.finalCoverage).toBe(0);
    expect(result.startingCoverage).toBe(0);
    expect(result.totalIterations).toBe(0);
    expect(result.commits).toHaveLength(0);
    // Should not invoke any iterations when initial test fails
    expect(mockRunIteration).not.toHaveBeenCalled();
  });

  it('should call createTaskLog with correct options when provided', async () => {
    const mockTaskLog = {
      message: vi.fn(),
      success: vi.fn(),
      error: vi.fn(),
    };
    const mockCreateTaskLog = vi.fn().mockReturnValue(mockTaskLog);

    mockRunIteration.mockResolvedValue({
      outcome: 'threshold_met',
      coverage: 85,
    });

    await runImprovementLoop({
      ...defaultOptions,
      createTaskLog: mockCreateTaskLog,
    });

    expect(mockCreateTaskLog).toHaveBeenCalledWith({
      title: 'Getting starting coverage',
      retainLog: true,
    });
    expect(mockTaskLog.message).toHaveBeenCalled();
    expect(mockTaskLog.success).toHaveBeenCalled();
  });

  it('should use noopLogger when logger not provided', async () => {
    mockRunIteration.mockResolvedValue({
      outcome: 'threshold_met',
      coverage: 85,
    });

    // Should not throw when no logger is provided
    const result = await runImprovementLoop(defaultOptions);

    expect(result.terminationReason).toBe('threshold_met');
  });
});
