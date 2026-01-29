import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runTestScript } from './runTestScript.js';

const mockRunProcess = vi.fn();
const mockExistsSync = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

vi.mock('node:fs', () => ({
  existsSync: (path: string) => mockExistsSync(path),
}));

describe('runTestScript', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
    mockExistsSync.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when test script passes and coverage file exists', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'All tests passed',
      stderr: '',
    });
    mockExistsSync.mockReturnValue(true);

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeSuccess();
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: '/path/to/test.sh',
        cwd: '/path/to/project',
      })
    );
  });

  it('should return error when test script fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: 'Tests failed',
    });

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Test script failed');
    expect(result).toBeFailureContaining('exit code 1');
  });

  it('should include stderr in error message when test script fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: 'Expected 5 to equal 6',
    });

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Expected 5 to equal 6');
  });

  it('should return error when coverage file is not generated', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'All tests passed',
      stderr: '',
    });
    mockExistsSync.mockReturnValue(false);

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Coverage report was not generated');
    expect(result).toBeFailureContaining('/path/to/coverage/lcov.info');
  });

  it('should return error when test script is killed by signal', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: null,
      signal: 'SIGKILL',
      stdout: '',
      stderr: '',
    });

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('terminated by signal SIGKILL');
  });

  it('should return error when process throws an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Failed to execute test script');
  });

  it('should check coverage file at the specified path', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: '',
      stderr: '',
    });
    mockExistsSync.mockReturnValue(true);

    await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/custom/path/coverage.info',
      workingDirectory: '/path/to/project',
    });

    expect(mockExistsSync).toHaveBeenCalledWith('/custom/path/coverage.info');
  });

  it('should return error when test script times out', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: null,
      signal: null,
      stdout: '',
      stderr: '',
      timedOut: true,
    });

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
      timeoutMs: 300000, // 5 minutes
    });

    expect(result).toBeFailureContaining('timed out');
    expect(result).toBeFailureContaining('5 minute');
  });

  it('should return error with 0 minutes when timeout not specified', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: null,
      signal: null,
      stdout: '',
      stderr: '',
      timedOut: true,
    });

    const result = await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('timed out');
    expect(result).toBeFailureContaining('0 minute');
  });

  it('should pass timeout to runProcess', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: '',
      stderr: '',
    });
    mockExistsSync.mockReturnValue(true);

    await runTestScript({
      testScriptPath: '/path/to/test.sh',
      coverageReportPath: '/path/to/coverage/lcov.info',
      workingDirectory: '/path/to/project',
      timeoutMs: 600000,
    });

    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        timeoutMs: 600000,
      })
    );
  });
});
