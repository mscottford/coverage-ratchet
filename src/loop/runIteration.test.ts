import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runIteration } from './runIteration';
import type { LoopOptions } from './types';

const mockInvokeClaude = vi.fn();
const mockBuildCoveragePrompt = vi.fn();
const mockRunTestScript = vi.fn();
const mockRunBootstrapScript = vi.fn();
const mockParseLcovReport = vi.fn();
const mockIsCoverageThresholdMet = vi.fn();
const mockGenerateCoverageSummary = vi.fn();
const mockGitClean = vi.fn();
const mockGitCommit = vi.fn();
const mockGitGetChangedFiles = vi.fn();
const mockGenerateCommitMessage = vi.fn();
const mockReadFile = vi.fn();
const mockWriteFile = vi.fn();
const mockGenerateSettings = vi.fn();

vi.mock('~/claude', () => ({
  invokeClaude: (options: unknown) => mockInvokeClaude(options),
  buildCoveragePrompt: (options: unknown) => mockBuildCoveragePrompt(options),
  generateCommitMessage: (options: unknown) =>
    mockGenerateCommitMessage(options),
  generateSettings: (options: unknown) => mockGenerateSettings(options),
  DEFAULT_ALLOWED_TOOLS: ['Read', 'Write', 'Edit', 'Glob', 'Grep'],
}));

vi.mock('~/preflight/runTestScript', () => ({
  runTestScript: (options: unknown) => mockRunTestScript(options),
}));

vi.mock('~/preflight/runBootstrapScript', () => ({
  runBootstrapScript: (options: unknown) => mockRunBootstrapScript(options),
}));

vi.mock('~/coverage', () => ({
  parseLcovReport: (content: unknown) => mockParseLcovReport(content),
  isCoverageThresholdMet: (report: unknown, threshold: unknown) =>
    mockIsCoverageThresholdMet(report, threshold),
  generateCoverageSummary: (report: unknown, threshold: unknown) =>
    mockGenerateCoverageSummary(report, threshold),
}));

vi.mock('~/git', () => ({
  gitClean: (path: unknown) => mockGitClean(path),
  gitCommit: (options: unknown) => mockGitCommit(options),
  gitGetChangedFiles: (path: unknown, pattern: unknown) =>
    mockGitGetChangedFiles(path, pattern),
}));

vi.mock('node:fs/promises', () => ({
  readFile: (path: unknown, encoding: unknown) => mockReadFile(path, encoding),
  writeFile: (path: unknown, content: unknown) => mockWriteFile(path, content),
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

describe('runIteration', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Set up default mock implementations
    mockGenerateSettings.mockReturnValue({ hooks: { PreToolUse: [] } });
    mockWriteFile.mockResolvedValue(undefined);
    mockRunBootstrapScript.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return threshold_met if coverage already meets threshold', async () => {
    // Read existing coverage report (from previous test run)
    mockReadFile.mockResolvedValue('SF:src/file.ts\nend_of_record\n');
    mockParseLcovReport.mockReturnValue({
      files: [],
      summary: { totalLines: 100, coveredLines: 85, lineCoveragePercent: 85 },
    });
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: true,
      currentCoverage: 85,
    });

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 80,
    });

    expect(result.outcome).toBe('threshold_met');
    if (result.outcome === 'threshold_met') {
      expect(result.coverage).toBe(85);
    }
    // No test run should happen when threshold is already met
    expect(mockRunTestScript).not.toHaveBeenCalled();
  });

  it('should invoke Claude to generate tests when coverage below threshold', async () => {
    const initialReport = {
      files: [
        { filePath: 'src/file.ts', lines: [], linesFound: 10, linesHit: 5 },
      ],
      summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
    };
    const improvedReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 6, lineCoveragePercent: 60 },
    };

    // Read existing coverage report, then improved report after tests
    mockReadFile
      .mockResolvedValueOnce('lcov content')
      .mockResolvedValueOnce('new lcov content');
    mockParseLcovReport
      .mockReturnValueOnce(initialReport)
      .mockReturnValueOnce(improvedReport);
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: false,
      currentCoverage: 50,
      gap: 30,
    });
    mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
    mockBuildCoveragePrompt.mockReturnValue('Prompt text');
    mockInvokeClaude.mockResolvedValue({
      success: true,
      output: 'Test generated',
    });
    // Only one test run - after Claude's changes
    mockRunTestScript.mockResolvedValue({ success: true });
    mockGitGetChangedFiles.mockResolvedValue(['src/file.test.ts']);
    mockGenerateCommitMessage.mockReturnValue('Add tests');
    mockGitCommit.mockResolvedValue({ success: true, commitHash: 'abc123' });

    await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(mockBuildCoveragePrompt).toHaveBeenCalled();
    expect(mockInvokeClaude).toHaveBeenCalled();
    // Only one test run should happen (after Claude changes)
    expect(mockRunTestScript).toHaveBeenCalledTimes(1);
  });

  it('should return test_failure when tests fail after Claude changes', async () => {
    const coverageReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
    };

    // Read existing coverage report
    mockReadFile.mockResolvedValue('lcov content');
    mockParseLcovReport.mockReturnValue(coverageReport);
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: false,
      currentCoverage: 50,
      gap: 30,
    });
    mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
    mockBuildCoveragePrompt.mockReturnValue('Prompt text');
    mockInvokeClaude.mockResolvedValue({
      success: true,
      output: 'Test generated',
    });

    // First test run fails, second (after revert) succeeds
    mockRunTestScript
      .mockResolvedValueOnce({
        success: false,
        errorMessage: 'Tests failed',
      })
      .mockResolvedValueOnce({ success: true });
    mockGitClean.mockResolvedValue({ success: true });

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(result.outcome).toBe('test_failure');
    if (result.outcome === 'test_failure') {
      expect(result.errorMessage).toContain('Tests failed');
    }
    expect(mockGitClean).toHaveBeenCalled();
    // Should run tests twice: once to verify changes, once after revert to regenerate coverage
    expect(mockRunTestScript).toHaveBeenCalledTimes(2);
  });

  it('should return claude_failure when Claude invocation fails', async () => {
    const coverageReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
    };

    // Read existing coverage report
    mockReadFile.mockResolvedValue('lcov content');
    mockParseLcovReport.mockReturnValue(coverageReport);
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: false,
      currentCoverage: 50,
      gap: 30,
    });
    mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
    mockBuildCoveragePrompt.mockReturnValue('Prompt text');
    mockInvokeClaude.mockResolvedValue({
      success: false,
      errorMessage: 'Claude failed',
    });
    mockGitClean.mockResolvedValue({ success: true });
    mockRunTestScript.mockResolvedValue({ success: true });

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(result.outcome).toBe('claude_failure');
    if (result.outcome === 'claude_failure') {
      expect(result.errorMessage).toContain('Claude failed');
    }
    // Test should run once after revert to regenerate coverage data
    expect(mockRunTestScript).toHaveBeenCalledTimes(1);
  });

  it('should commit changes and return success when coverage improves', async () => {
    const initialReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
    };
    const improvedReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 6, lineCoveragePercent: 60 },
    };

    // Read existing coverage report, then improved report after tests
    mockReadFile
      .mockResolvedValueOnce('initial lcov')
      .mockResolvedValueOnce('improved lcov');
    mockParseLcovReport
      .mockReturnValueOnce(initialReport)
      .mockReturnValueOnce(improvedReport);
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: false,
      currentCoverage: 50,
      gap: 30,
    });
    mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
    mockBuildCoveragePrompt.mockReturnValue('Prompt text');
    mockInvokeClaude.mockResolvedValue({
      success: true,
      output: 'Test generated',
    });
    // Only one test run - after Claude's changes
    mockRunTestScript.mockResolvedValue({ success: true });
    mockGitGetChangedFiles.mockResolvedValue(['src/file.test.ts']);
    mockGenerateCommitMessage.mockReturnValue('Add tests to increase coverage');
    mockGitCommit.mockResolvedValue({ success: true, commitHash: 'def456' });

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(result.outcome).toBe('success');
    if (result.outcome === 'success') {
      expect(result.coverageAfter).toBe(60);
      expect(result.commitHash).toBe('def456');
    }
    // Only one test run should happen
    expect(mockRunTestScript).toHaveBeenCalledTimes(1);
  });

  describe('allowed tools', () => {
    beforeEach(() => {
      // Set up common mocks for allowed tools tests
      const coverageReport = {
        files: [],
        summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
      };
      mockReadFile.mockResolvedValue('lcov content');
      mockParseLcovReport.mockReturnValue(coverageReport);
      mockIsCoverageThresholdMet.mockReturnValue({
        thresholdMet: false,
        currentCoverage: 50,
        gap: 30,
      });
      mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
      mockBuildCoveragePrompt.mockReturnValue('Prompt text');
      mockInvokeClaude.mockResolvedValue({
        success: true,
        output: 'Test generated',
      });
      mockRunTestScript.mockResolvedValue({ success: true });
      mockGitGetChangedFiles.mockResolvedValue(['src/file.test.ts']);
      mockGenerateCommitMessage.mockReturnValue('Add tests');
      mockGitCommit.mockResolvedValue({ success: true, commitHash: 'abc123' });
    });

    it('should use default tools when neither allowedTools nor additionalAllowedTools is specified', async () => {
      await runIteration({
        loopOptions: defaultOptions,
        iterationNumber: 1,
        previousCoverage: 50,
      });

      const invokeCall = mockInvokeClaude.mock.calls[0][0];
      // Should include defaults plus the test script
      expect(invokeCall.allowedTools).toContain('Read');
      expect(invokeCall.allowedTools).toContain('Write');
      expect(invokeCall.allowedTools).toContain('Edit');
      expect(invokeCall.allowedTools).toContain(
        `Bash(${defaultOptions.testScriptPath})`
      );
    });

    it('should append additionalAllowedTools to defaults', async () => {
      await runIteration({
        loopOptions: {
          ...defaultOptions,
          additionalAllowedTools: ['Bash(make test*)', 'Bash(cargo test*)'],
        },
        iterationNumber: 1,
        previousCoverage: 50,
      });

      const invokeCall = mockInvokeClaude.mock.calls[0][0];
      // Should include defaults
      expect(invokeCall.allowedTools).toContain('Read');
      expect(invokeCall.allowedTools).toContain('Write');
      // Should include additional tools
      expect(invokeCall.allowedTools).toContain('Bash(make test*)');
      expect(invokeCall.allowedTools).toContain('Bash(cargo test*)');
      // Should include test script
      expect(invokeCall.allowedTools).toContain(
        `Bash(${defaultOptions.testScriptPath})`
      );
    });

    it('should replace defaults when allowedTools is specified', async () => {
      await runIteration({
        loopOptions: {
          ...defaultOptions,
          allowedTools: ['Read', 'CustomTool'],
        },
        iterationNumber: 1,
        previousCoverage: 50,
      });

      const invokeCall = mockInvokeClaude.mock.calls[0][0];
      // Should include specified tools
      expect(invokeCall.allowedTools).toContain('Read');
      expect(invokeCall.allowedTools).toContain('CustomTool');
      // Should NOT include defaults that weren't specified
      expect(invokeCall.allowedTools).not.toContain('Write');
      expect(invokeCall.allowedTools).not.toContain('Glob');
      // Should still include test script
      expect(invokeCall.allowedTools).toContain(
        `Bash(${defaultOptions.testScriptPath})`
      );
    });

    it('should ignore additionalAllowedTools when allowedTools is specified', async () => {
      await runIteration({
        loopOptions: {
          ...defaultOptions,
          allowedTools: ['Read', 'CustomTool'],
          additionalAllowedTools: ['Bash(make test*)'],
        },
        iterationNumber: 1,
        previousCoverage: 50,
      });

      const invokeCall = mockInvokeClaude.mock.calls[0][0];
      // Should include specified allowedTools
      expect(invokeCall.allowedTools).toContain('Read');
      expect(invokeCall.allowedTools).toContain('CustomTool');
      // Should NOT include additionalAllowedTools when allowedTools is specified
      expect(invokeCall.allowedTools).not.toContain('Bash(make test*)');
    });
  });

  it('should commit even if coverage does not improve (tests pass)', async () => {
    const coverageReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
    };

    // Read existing coverage report (same coverage before and after)
    mockReadFile.mockResolvedValue('lcov content');
    mockParseLcovReport.mockReturnValue(coverageReport);
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: false,
      currentCoverage: 50,
      gap: 30,
    });
    mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
    mockBuildCoveragePrompt.mockReturnValue('Prompt text');
    mockInvokeClaude.mockResolvedValue({
      success: true,
      output: 'Test generated',
    });
    // Test run succeeds but coverage doesn't improve
    mockRunTestScript.mockResolvedValue({ success: true });
    mockGitGetChangedFiles.mockResolvedValue(['src/file.test.ts']);
    mockGenerateCommitMessage.mockReturnValue('Add tests');
    mockGitCommit.mockResolvedValue({ success: true, commitHash: 'abc123' });

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    // Should still commit even without coverage improvement
    expect(result.outcome).toBe('success');
    expect(mockGitClean).not.toHaveBeenCalled();
    expect(mockGitCommit).toHaveBeenCalled();
  });

  it('should return error when git commit fails', async () => {
    const initialReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
    };
    const improvedReport = {
      files: [],
      summary: { totalLines: 10, coveredLines: 6, lineCoveragePercent: 60 },
    };

    mockReadFile
      .mockResolvedValueOnce('initial lcov')
      .mockResolvedValueOnce('improved lcov');
    mockParseLcovReport
      .mockReturnValueOnce(initialReport)
      .mockReturnValueOnce(improvedReport);
    mockIsCoverageThresholdMet.mockReturnValue({
      thresholdMet: false,
      currentCoverage: 50,
      gap: 30,
    });
    mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
    mockBuildCoveragePrompt.mockReturnValue('Prompt text');
    mockInvokeClaude.mockResolvedValue({
      success: true,
      output: 'Test generated',
    });
    mockRunTestScript.mockResolvedValue({ success: true });
    mockGitGetChangedFiles.mockResolvedValue(['src/file.test.ts']);
    mockGenerateCommitMessage.mockReturnValue('Add tests');
    mockGitCommit.mockResolvedValue({
      success: false,
      errorMessage: 'nothing to commit, working tree clean',
    });

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(result.outcome).toBe('error');
    if (result.outcome === 'error') {
      expect(result.errorMessage).toContain('Failed to commit');
      expect(result.errorMessage).toContain('nothing to commit');
    }
  });

  it('should return error when an unexpected exception is thrown', async () => {
    // Simulate an unexpected error by having readFile throw
    mockReadFile.mockRejectedValue(new Error('ENOENT: file not found'));

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(result.outcome).toBe('error');
    if (result.outcome === 'error') {
      expect(result.errorMessage).toContain('ENOENT');
      expect(result.errorMessage).toContain('file not found');
    }
  });

  it('should handle non-Error objects in catch block', async () => {
    // Simulate a non-Error being thrown
    mockReadFile.mockRejectedValue('string error message');

    const result = await runIteration({
      loopOptions: defaultOptions,
      iterationNumber: 1,
      previousCoverage: 50,
    });

    expect(result.outcome).toBe('error');
    if (result.outcome === 'error') {
      expect(result.errorMessage).toBe('string error message');
    }
  });

  describe('bootstrap script execution', () => {
    it('should run bootstrap script after Claude failure when bootstrapScriptPath is provided', async () => {
      const coverageReport = {
        files: [],
        summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
      };

      mockReadFile.mockResolvedValue('lcov content');
      mockParseLcovReport.mockReturnValue(coverageReport);
      mockIsCoverageThresholdMet.mockReturnValue({
        thresholdMet: false,
        currentCoverage: 50,
        gap: 30,
      });
      mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
      mockBuildCoveragePrompt.mockReturnValue('Prompt text');
      mockInvokeClaude.mockResolvedValue({
        success: false,
        errorMessage: 'Claude failed',
      });
      mockGitClean.mockResolvedValue({ success: true });
      mockRunTestScript.mockResolvedValue({ success: true });

      await runIteration({
        loopOptions: {
          ...defaultOptions,
          bootstrapScriptPath: '/path/to/bootstrap.sh',
        },
        iterationNumber: 1,
        previousCoverage: 50,
      });

      expect(mockRunBootstrapScript).toHaveBeenCalledWith({
        bootstrapScriptPath: '/path/to/bootstrap.sh',
        workingDirectory: '/path/to/worktree',
      });
    });

    it('should run bootstrap script after test failure when bootstrapScriptPath is provided', async () => {
      const coverageReport = {
        files: [],
        summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
      };

      mockReadFile.mockResolvedValue('lcov content');
      mockParseLcovReport.mockReturnValue(coverageReport);
      mockIsCoverageThresholdMet.mockReturnValue({
        thresholdMet: false,
        currentCoverage: 50,
        gap: 30,
      });
      mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
      mockBuildCoveragePrompt.mockReturnValue('Prompt text');
      mockInvokeClaude.mockResolvedValue({
        success: true,
        output: 'Test generated',
      });
      // First test run fails, second (after bootstrap) succeeds
      mockRunTestScript
        .mockResolvedValueOnce({
          success: false,
          errorMessage: 'Tests failed',
        })
        .mockResolvedValueOnce({ success: true });
      mockGitClean.mockResolvedValue({ success: true });

      await runIteration({
        loopOptions: {
          ...defaultOptions,
          bootstrapScriptPath: '/path/to/bootstrap.sh',
        },
        iterationNumber: 1,
        previousCoverage: 50,
      });

      expect(mockRunBootstrapScript).toHaveBeenCalledWith({
        bootstrapScriptPath: '/path/to/bootstrap.sh',
        workingDirectory: '/path/to/worktree',
      });
    });

    it('should not run bootstrap script when bootstrapScriptPath is not provided', async () => {
      const coverageReport = {
        files: [],
        summary: { totalLines: 10, coveredLines: 5, lineCoveragePercent: 50 },
      };

      mockReadFile.mockResolvedValue('lcov content');
      mockParseLcovReport.mockReturnValue(coverageReport);
      mockIsCoverageThresholdMet.mockReturnValue({
        thresholdMet: false,
        currentCoverage: 50,
        gap: 30,
      });
      mockGenerateCoverageSummary.mockReturnValue('Coverage summary text');
      mockBuildCoveragePrompt.mockReturnValue('Prompt text');
      mockInvokeClaude.mockResolvedValue({
        success: false,
        errorMessage: 'Claude failed',
      });
      mockGitClean.mockResolvedValue({ success: true });
      mockRunTestScript.mockResolvedValue({ success: true });

      await runIteration({
        loopOptions: defaultOptions, // No bootstrapScriptPath
        iterationNumber: 1,
        previousCoverage: 50,
      });

      expect(mockRunBootstrapScript).not.toHaveBeenCalled();
    });
  });
});
