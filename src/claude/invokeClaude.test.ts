import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TaskLog, TaskLogFactory } from '~/types/index';
import { invokeClaude } from './invokeClaude';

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
      allowedTools: [],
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
      allowedTools: [],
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
      allowedTools: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Claude invocation failed');
    }
  });

  it('should return error message without stderr when stderr is empty', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      signal: null,
      stdout: '',
      stderr: '',
    });

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
      allowedTools: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toBe(
        'Claude invocation failed with exit code 1'
      );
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
      allowedTools: [],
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
      allowedTools: [],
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
      allowedTools: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('command not found');
    }
  });

  it('should handle process throwing a non-Error', async () => {
    mockRunProcess.mockRejectedValue('unexpected string error');

    const result = await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
      allowedTools: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('unexpected string error');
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

  it('should not include allowedTools flag when empty array provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Done',
      stderr: '',
    });

    await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
      allowedTools: [],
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
      allowedTools: [],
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
      allowedTools: [],
    });

    const callArgs = mockRunProcess.mock.calls[0][0].args;
    expect(callArgs).not.toContain('--settings');
  });

  it('should pass timeoutMs when provided', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: 'Done',
      stderr: '',
    });

    await invokeClaude({
      prompt: 'Write a test',
      workingDirectory: '/path/to/project',
      allowedTools: [],
      timeoutMs: 60000,
    });

    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        timeoutMs: 60000,
      })
    );
  });

  describe('timeout handling', () => {
    it('should return error when process times out', async () => {
      mockRunProcess.mockResolvedValue({
        exitCode: null,
        signal: null,
        stdout: '',
        stderr: '',
        timedOut: true,
      });

      const result = await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        timeoutMs: 60000,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errorMessage).toContain('Claude timed out');
        expect(result.errorMessage).toContain('1 minute');
      }
    });

    it('should show 0 minutes when timeoutMs is not provided', async () => {
      mockRunProcess.mockResolvedValue({
        exitCode: null,
        signal: null,
        stdout: '',
        stderr: '',
        timedOut: true,
      });

      const result = await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        // When no timeout is specified, the timeout duration defaults to 0 minutes
        expect(result.errorMessage).toBe('Claude timed out after 0 minute(s).');
      }
    });
  });

  describe('streaming JSON parsing', () => {
    it('should extract final result from result event', async () => {
      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        // Simulate streaming JSON events
        onStdoutLine?.(
          JSON.stringify({ type: 'result', result: 'Final output from Claude' })
        );
        return {
          exitCode: 0,
          signal: null,
          stdout: 'stdout fallback',
          stderr: '',
        };
      });

      const result = await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.output).toBe('Final output from Claude');
      }
    });

    it('should handle result event with empty result', async () => {
      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        onStdoutLine?.(JSON.stringify({ type: 'result', result: null }));
        return {
          exitCode: 0,
          signal: null,
          stdout: 'stdout fallback',
          stderr: '',
        };
      });

      const result = await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.output).toBe('');
      }
    });

    it('should log text content from assistant messages', async () => {
      const loggedMessages: string[] = [];
      const mockTaskLog: TaskLog = {
        message: (msg: string) => loggedMessages.push(msg),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        onStdoutLine?.(
          JSON.stringify({
            type: 'assistant',
            message: {
              content: [{ type: 'text', text: 'Writing tests for the module' }],
            },
          })
        );
        return {
          exitCode: 0,
          signal: null,
          stdout: 'Done',
          stderr: '',
        };
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(loggedMessages).toContain('Writing tests for the module');
    });

    it('should log tool use from assistant messages', async () => {
      const loggedMessages: string[] = [];
      const mockTaskLog: TaskLog = {
        message: (msg: string) => loggedMessages.push(msg),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        onStdoutLine?.(
          JSON.stringify({
            type: 'assistant',
            message: {
              content: [
                {
                  type: 'tool_use',
                  name: 'Read',
                  input: { file_path: '/src/test.ts' },
                },
              ],
            },
          })
        );
        return {
          exitCode: 0,
          signal: null,
          stdout: 'Done',
          stderr: '',
        };
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(loggedMessages).toContain('Read: /src/test.ts');
    });

    it('should handle invalid JSON in stdout', async () => {
      const loggedMessages: string[] = [];
      const mockTaskLog: TaskLog = {
        message: (msg: string) => loggedMessages.push(msg),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        onStdoutLine?.('this is not valid JSON');
        return {
          exitCode: 0,
          signal: null,
          stdout: 'Done',
          stderr: '',
        };
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(loggedMessages).toContain('this is not valid JSON');
    });

    it('should not log empty lines from stdout', async () => {
      const loggedMessages: string[] = [];
      const mockTaskLog: TaskLog = {
        message: (msg: string) => loggedMessages.push(msg),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        onStdoutLine?.('   ');
        onStdoutLine?.('');
        return {
          exitCode: 0,
          signal: null,
          stdout: 'Done',
          stderr: '',
        };
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      // Should not have logged the empty/whitespace lines
      expect(
        loggedMessages.filter((m) => m.trim() === '' || m === '   ')
      ).toHaveLength(0);
    });

    it('should log stderr lines', async () => {
      const loggedMessages: string[] = [];
      const mockTaskLog: TaskLog = {
        message: (msg: string) => loggedMessages.push(msg),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockImplementation(async (options) => {
        const { onStderrLine } = options;
        onStderrLine?.('Warning: something happened');
        return {
          exitCode: 0,
          signal: null,
          stdout: 'Done',
          stderr: '',
        };
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(loggedMessages).toContain('Warning: something happened');
    });
  });

  describe('formatToolDetail', () => {
    const runWithToolUse = async (
      toolName: string,
      input?: Record<string, unknown>
    ) => {
      const loggedMessages: string[] = [];
      const mockTaskLog: TaskLog = {
        message: (msg: string) => loggedMessages.push(msg),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockImplementation(async (options) => {
        const { onStdoutLine } = options;
        onStdoutLine?.(
          JSON.stringify({
            type: 'assistant',
            message: {
              content: [{ type: 'tool_use', name: toolName, input }],
            },
          })
        );
        return {
          exitCode: 0,
          signal: null,
          stdout: 'Done',
          stderr: '',
        };
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      return loggedMessages;
    };

    it('should format Bash tool with command', async () => {
      const messages = await runWithToolUse('Bash', { command: 'npm test' });
      expect(messages).toContain('Bash: npm test');
    });

    it('should truncate long Bash commands', async () => {
      const longCommand = 'a'.repeat(150);
      const messages = await runWithToolUse('Bash', { command: longCommand });
      expect(messages[0]).toContain('Bash: ');
      expect(messages[0]).toContain('...');
      expect(messages[0].length).toBeLessThan(150);
    });

    it('should format Read tool with file_path', async () => {
      const messages = await runWithToolUse('Read', {
        file_path: '/path/to/file.ts',
      });
      expect(messages).toContain('Read: /path/to/file.ts');
    });

    it('should format Write tool with file_path', async () => {
      const messages = await runWithToolUse('Write', {
        file_path: '/path/to/file.ts',
      });
      expect(messages).toContain('Write: /path/to/file.ts');
    });

    it('should format Edit tool with file_path', async () => {
      const messages = await runWithToolUse('Edit', {
        file_path: '/path/to/file.ts',
      });
      expect(messages).toContain('Edit: /path/to/file.ts');
    });

    it('should format Task tool with description', async () => {
      const messages = await runWithToolUse('Task', {
        description: 'Analyze the codebase',
      });
      expect(messages).toContain('Task: Analyze the codebase');
    });

    it('should format Glob tool with pattern', async () => {
      const messages = await runWithToolUse('Glob', {
        pattern: '**/*.test.ts',
      });
      expect(messages).toContain('Glob: **/*.test.ts');
    });

    it('should format Grep tool with pattern', async () => {
      const messages = await runWithToolUse('Grep', {
        pattern: 'function\\s+',
      });
      expect(messages).toContain('Grep: function\\s+');
    });

    it('should show generic message for unknown tool', async () => {
      const messages = await runWithToolUse('CustomTool', { foo: 'bar' });
      expect(messages).toContain('Using tool: CustomTool');
    });

    it('should show generic message for tool with no input', async () => {
      const messages = await runWithToolUse('Read', undefined);
      expect(messages).toContain('Using tool: Read');
    });

    it('should show generic message for Bash without command', async () => {
      const messages = await runWithToolUse('Bash', { other: 'param' });
      expect(messages).toContain('Using tool: Bash');
    });

    it('should show generic message for Read without file_path', async () => {
      const messages = await runWithToolUse('Read', { other: 'param' });
      expect(messages).toContain('Using tool: Read');
    });

    it('should show generic message for Write without file_path', async () => {
      const messages = await runWithToolUse('Write', { content: 'data' });
      expect(messages).toContain('Using tool: Write');
    });

    it('should show generic message for Edit without file_path', async () => {
      const messages = await runWithToolUse('Edit', { old: 'a', new: 'b' });
      expect(messages).toContain('Using tool: Edit');
    });

    it('should show generic message for Task without description', async () => {
      const messages = await runWithToolUse('Task', { prompt: 'something' });
      expect(messages).toContain('Using tool: Task');
    });

    it('should show generic message for Glob without pattern', async () => {
      const messages = await runWithToolUse('Glob', { path: '/some/path' });
      expect(messages).toContain('Using tool: Glob');
    });

    it('should show generic message for Grep without pattern', async () => {
      const messages = await runWithToolUse('Grep', { file: 'test.ts' });
      expect(messages).toContain('Using tool: Grep');
    });
  });

  describe('TaskLog integration', () => {
    it('should call error on TaskLog when timeout occurs', async () => {
      const mockTaskLog: TaskLog = {
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockResolvedValue({
        exitCode: null,
        signal: null,
        stdout: '',
        stderr: '',
        timedOut: true,
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
        timeoutMs: 60000,
      });

      expect(mockTaskLog.error).toHaveBeenCalledWith('Claude timed out');
    });

    it('should call error on TaskLog when terminated by signal', async () => {
      const mockTaskLog: TaskLog = {
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockResolvedValue({
        exitCode: null,
        signal: 'SIGKILL',
        stdout: '',
        stderr: '',
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockTaskLog.error).toHaveBeenCalledWith('Claude terminated');
    });

    it('should call error on TaskLog when exit code is non-zero', async () => {
      const mockTaskLog: TaskLog = {
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockResolvedValue({
        exitCode: 1,
        signal: null,
        stdout: '',
        stderr: 'Error',
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockTaskLog.error).toHaveBeenCalledWith('Claude failed');
    });

    it('should call error on TaskLog when process throws', async () => {
      const mockTaskLog: TaskLog = {
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockRejectedValue(new Error('Process failed'));

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockTaskLog.error).toHaveBeenCalledWith('Claude failed');
    });

    it('should call success on TaskLog when Claude completes successfully', async () => {
      const mockTaskLog: TaskLog = {
        message: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
      };
      const mockCreateTaskLog: TaskLogFactory = () => mockTaskLog;

      mockRunProcess.mockResolvedValue({
        exitCode: 0,
        signal: null,
        stdout: 'Done',
        stderr: '',
      });

      await invokeClaude({
        prompt: 'Write a test',
        workingDirectory: '/path/to/project',
        allowedTools: [],
        createTaskLog: mockCreateTaskLog,
      });

      expect(mockTaskLog.success).toHaveBeenCalledWith('Claude completed');
    });
  });
});
