import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkGhAuth, checkGhCli } from './checkGhCli.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('checkGhCli', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when gh --version succeeds', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'gh version 2.40.0 (2024-01-15)\n',
      stderr: '',
    });

    const result = await checkGhCli();

    expect(result).toBeSuccess();
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'gh',
        args: ['--version'],
      })
    );
  });

  it('should return error when gh is not in PATH', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 127,
      stdout: '',
      stderr: 'command not found: gh',
    });

    const result = await checkGhCli();

    expect(result).toBeFailureContaining('GitHub CLI (gh) is not installed');
  });

  it('should return error when gh returns non-zero exit code', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'some error',
    });

    const result = await checkGhCli();

    expect(result).toBeFailureContaining('GitHub CLI check failed');
  });

  it('should include version in success result when available', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: 'gh version 2.40.0 (2024-01-15)\n',
      stderr: '',
    });

    const result = await checkGhCli();

    expect(result).toBeSuccessWithVersion('gh version 2.40.0 (2024-01-15)');
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await checkGhCli();

    expect(result).toBeFailureContaining('Failed to execute GitHub CLI');
  });
});

describe('checkGhAuth', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when gh auth status succeeds', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: 'Logged in to github.com as username',
    });

    const result = await checkGhAuth();

    expect(result).toBeSuccess();
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'gh',
        args: ['auth', 'status'],
      })
    );
  });

  it('should return error when not authenticated', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'You are not logged into any GitHub hosts.',
    });

    const result = await checkGhAuth();

    expect(result).toBeFailureContaining('not authenticated');
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await checkGhAuth();

    expect(result).toBeFailureContaining(
      'Failed to check GitHub authentication'
    );
  });
});
