import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkClaudeCli } from './checkClaudeCli.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('checkClaudeCli', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when claude --version succeeds', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'claude 1.0.0',
      stderr: '',
    });

    const result = await checkClaudeCli();

    expect(result).toBeSuccess();
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'claude',
        args: ['--version'],
      })
    );
  });

  it('should return error when claude is not in PATH', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 127,
      stdout: '',
      stderr: 'command not found: claude',
    });

    const result = await checkClaudeCli();

    expect(result).toBeFailureContaining('Claude CLI is not installed');
  });

  it('should return error when claude returns non-zero exit code', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'some error',
    });

    const result = await checkClaudeCli();

    expect(result).toBeFailureContaining('Claude CLI check failed');
  });

  it('should include version in success result when available', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'claude version 1.2.3\n',
      stderr: '',
    });

    const result = await checkClaudeCli();

    expect(result).toBeSuccessWithVersion('claude version 1.2.3');
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await checkClaudeCli();

    expect(result).toBeFailureContaining('Failed to execute Claude CLI');
  });
});
