import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { invokeClaude } from './invokeClaude.js';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('invokeClaude', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should invoke claude with the prompt via stdin', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Claude response',
      stderr: '',
    });

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'claude',
        args: expect.arrayContaining([
          '--print',
          '--verbose',
          '--output-format',
          'stream-json',
        ]),
        cwd: '/path/to/project',
        input: 'Write a test',
      })
    );
  });

  it('should return success with output when claude succeeds', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Test generated successfully',
      stderr: '',
    });

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.output).toBe('Test generated successfully');
    }
  });

  it('should return error when claude exits with non-zero code', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: 'Error occurred',
    });

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Claude invocation failed');
    }
  });

  it('should include stderr in error message', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: 'API rate limit exceeded',
    });

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('API rate limit exceeded');
    }
  });

  it('should return error when process is killed by signal', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: null,
      signal: 'SIGTERM',
      stdout: '',
      stderr: '',
    });

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('SIGTERM');
    }
  });

  it('should handle process throwing an error', async () => {
    mockRunProcess.mockRejectedValue(new Error('ENOENT: command not found'));

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('command not found');
    }
  });

  it('should pass allowedTools when provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Done',
      stderr: '',
    });

    await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
      allowedTools: ['Edit', 'Write', 'Read'],
    });

    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        args: expect.arrayContaining(['--allowedTools', 'Edit,Write,Read']),
      })
    );
  });

  it('should not include allowedTools flag when not provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Done',
      stderr: '',
    });

    await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    const callArgs = mockRunProcess.mock.calls[0][0].args;
    expect(callArgs).not.toContain('--allowedTools');
  });

  it('should pass settingsPath when provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Done',
      stderr: '',
    });

    await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
      settingsPath: '/tmp/claude-settings.json',
    });

    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        args: expect.arrayContaining([
          '--settings',
          '/tmp/claude-settings.json',
        ]),
      })
    );
  });

  it('should not include settings flag when settingsPath not provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Done',
      stderr: '',
    });

    await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
    });

    const callArgs = mockRunProcess.mock.calls[0][0].args;
    expect(callArgs).not.toContain('--settings');
  });
});
