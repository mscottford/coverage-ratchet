import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunCommandOptions } from './configureRunCommand';
import { handleRunCommand } from './handleRunCommand';

// Mock dependencies
vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  log: {
    message: vi.fn(),
  },
  outro: vi.fn(),
  taskLog: vi.fn(() => ({
    message: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  })),
}));

vi.mock('~/inputs', () => ({
  collectInputs: vi.fn(),
}));

vi.mock('~/logging/index', () => ({
  initFileLogger: vi.fn(),
}));

vi.mock('~/runner', () => ({
  runCoverageRatchet: vi.fn(),
}));

// Import mocked modules
import { intro, log, outro } from '@clack/prompts';
import { collectInputs } from '~/inputs';
import { initFileLogger } from '~/logging/index';
import { runCoverageRatchet } from '~/runner';

describe('handleRunCommand', () => {
  const mockProjectOptions = {
    projectPath: '/test/project',
    testScriptPath: '/test/script.sh',
    coverageResultsFilePath: '/test/lcov.info',
    coverageThreshold: 80,
    testFilePattern: '**/*.test.ts',
    useWorktree: true,
    branchName: 'coverage-ratchet',
    baseBranch: 'main',
    continueExisting: true,
    failureThreshold: 5,
    testTimeoutMinutes: 5,
    claudeTimeoutMinutes: 20,
    createPullRequest: true,
    commitAuthorName: 'Test Author',
    commitAuthorEmail: 'test@example.com',
    allowedTools: ['Read', 'Write'],
    logFilePath: '/test/log.txt',
  };

  const mockOptions: RunCommandOptions = {
    interactive: false,
    project: '/test/project',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(collectInputs).mockResolvedValue(mockProjectOptions);
    // Mock process.exit to prevent test from actually exiting
    vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit called');
    });
  });

  it('should display welcome messages', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: true,
      summary: 'Test summary',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(intro).toHaveBeenCalledWith('Welcome to Coverage Ratchet!');
    expect(log.message).toHaveBeenCalledWith(
      "Let's upgrade your project's test coverage with some help from Claude Code."
    );
  });

  it('should collect inputs with provided options', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: true,
      summary: 'Test summary',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(collectInputs).toHaveBeenCalledWith(mockOptions);
  });

  it('should initialize file logger with log file path', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: true,
      summary: 'Test summary',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(initFileLogger).toHaveBeenCalledWith('/test/log.txt');
  });

  it('should run coverage ratchet with project options and logger', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: true,
      summary: 'Test summary',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(runCoverageRatchet).toHaveBeenCalledWith({
      projectOptions: mockProjectOptions,
      createTaskLog: expect.any(Function),
      logger: log,
    });
  });

  it('should exit with code 0 on success', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: true,
      summary: 'Coverage improved!',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(log.message).toHaveBeenCalledWith('Coverage improved!');
    expect(outro).toHaveBeenCalledWith('Coverage improvement complete!');
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should exit with code 1 on failure', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: false,
      summary: 'Failed to improve coverage',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(outro).toHaveBeenCalledWith('Exiting.');
    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it('should display error message on failure when provided', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: false,
      summary: 'Failed to improve coverage',
      errorMessage: 'Something went wrong',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    expect(log.message).toHaveBeenCalledWith('Something went wrong');
    expect(outro).toHaveBeenCalledWith('Exiting.');
    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it('should not display error message on failure when not provided', async () => {
    vi.mocked(runCoverageRatchet).mockResolvedValue({
      success: false,
      summary: 'Failed to improve coverage',
    });

    await expect(handleRunCommand(mockOptions)).rejects.toThrow(
      'process.exit called'
    );

    // log.message is called for welcome message, but not for error
    expect(log.message).toHaveBeenCalledTimes(1);
    expect(log.message).toHaveBeenCalledWith(
      "Let's upgrade your project's test coverage with some help from Claude Code."
    );
  });
});
