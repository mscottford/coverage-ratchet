import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkGitCli } from './checkGitCli.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('checkGitCli', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when git --version succeeds', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'git version 2.43.0\n',
      stderr: '',
    });

    const result = await checkGitCli();

    expect(result).toBeSuccess();
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['--version'],
      })
    );
  });

  it('should return error when git is not in PATH', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 127,
      stdout: '',
      stderr: 'command not found: git',
    });

    const result = await checkGitCli();

    expect(result).toBeFailureContaining('Git is not installed');
  });

  it('should return error when git returns non-zero exit code', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'some error',
    });

    const result = await checkGitCli();

    expect(result).toBeFailureContaining('Git check failed');
  });

  it('should include version in success result when available', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'git version 2.43.0\n',
      stderr: '',
    });

    const result = await checkGitCli();

    expect(result).toBeSuccessWithVersion('git version 2.43.0');
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await checkGitCli();

    expect(result).toBeFailureContaining('Failed to execute git');
  });
});
