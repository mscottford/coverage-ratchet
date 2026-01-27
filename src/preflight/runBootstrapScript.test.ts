import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runBootstrapScript } from './runBootstrapScript.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('runBootstrapScript', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return success when no bootstrap script is provided', async () => {
    const result = await runBootstrapScript({
      bootstrapScriptPath: undefined,
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeSuccess();
    expect(mockRunProcess).not.toHaveBeenCalled();
  });

  it('should return success when bootstrap script runs successfully', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Bootstrap complete',
      stderr: '',
    });

    const result = await runBootstrapScript({
      bootstrapScriptPath: '/path/to/bootstrap.sh',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeSuccess();
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: '/path/to/bootstrap.sh',
        cwd: '/path/to/project',
      })
    );
  });

  it('should return error when bootstrap script exits with non-zero code', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: 'Something went wrong',
    });

    const result = await runBootstrapScript({
      bootstrapScriptPath: '/path/to/bootstrap.sh',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Bootstrap script failed');
    expect(result).toBeFailureContaining('exit code 1');
  });

  it('should include stderr in error message when available', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: 'Missing dependency: foo',
    });

    const result = await runBootstrapScript({
      bootstrapScriptPath: '/path/to/bootstrap.sh',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Missing dependency: foo');
  });

  it('should return error when bootstrap script is killed by signal', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: null,
      signal: 'SIGTERM',
      stdout: '',
      stderr: '',
    });

    const result = await runBootstrapScript({
      bootstrapScriptPath: '/path/to/bootstrap.sh',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('terminated by signal SIGTERM');
  });

  it('should return error when process throws an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await runBootstrapScript({
      bootstrapScriptPath: '/path/to/bootstrap.sh',
      workingDirectory: '/path/to/project',
    });

    expect(result).toBeFailureContaining('Failed to execute bootstrap script');
  });
});
