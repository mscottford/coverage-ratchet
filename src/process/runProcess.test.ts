import os from 'node:os';
import { describe, expect, it } from 'vitest';
import { runProcess } from './runProcess.js';

describe('runProcess', () => {
  it('should run a simple command and return exit code 0', async () => {
    const stdoutLines: string[] = [];
    const result = await runProcess({
      command: 'echo',
      args: ['hello world'],
      onStdoutLine: (line) => stdoutLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(result.signal).toBe(null);
    expect(stdoutLines).toEqual(['hello world']);
  });

  it('should capture stderr output', async () => {
    const stderrLines: string[] = [];
    const result = await runProcess({
      command: 'node',
      args: ['-e', 'console.error("error message")'],
      onStderrLine: (line) => stderrLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(stderrLines).toEqual(['error message']);
  });

  it('should capture both stdout and stderr', async () => {
    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];
    const result = await runProcess({
      command: 'node',
      args: ['-e', 'console.log("stdout"); console.error("stderr")'],
      onStdoutLine: (line) => stdoutLines.push(line),
      onStderrLine: (line) => stderrLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(stdoutLines).toEqual(['stdout']);
    expect(stderrLines).toEqual(['stderr']);
  });

  it('should return non-zero exit code on failure', async () => {
    const result = await runProcess({
      command: 'node',
      args: ['-e', 'process.exit(1)'],
    });

    expect(result.exitCode).toBe(1);
    expect(result.signal).toBe(null);
  });

  it('should handle multi-line output', async () => {
    const stdoutLines: string[] = [];
    const result = await runProcess({
      command: 'node',
      args: ['-e', 'console.log("line1\\nline2\\nline3")'],
      onStdoutLine: (line) => stdoutLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(stdoutLines).toEqual(['line1', 'line2', 'line3']);
  });

  it('should work without callbacks', async () => {
    const result = await runProcess({
      command: 'echo',
      args: ['test'],
    });

    expect(result.exitCode).toBe(0);
    expect(result.signal).toBe(null);
  });

  it('should reject on invalid command', async () => {
    await expect(
      runProcess({
        command: 'this-command-does-not-exist',
      })
    ).rejects.toThrow();
  });

  it('should handle commands with no output', async () => {
    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];
    const result = await runProcess({
      command: 'node',
      args: ['-e', '// do nothing'],
      onStdoutLine: (line) => stdoutLines.push(line),
      onStderrLine: (line) => stderrLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(stdoutLines).toEqual([]);
    expect(stderrLines).toEqual([]);
  });

  it('should respect working directory option', async () => {
    const stdoutLines: string[] = [];
    const result = await runProcess({
      command: 'node',
      args: ['-e', 'console.log(process.cwd())'],
      cwd: os.homedir(),
      onStdoutLine: (line) => stdoutLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(stdoutLines[0]).toBe(os.homedir());
  });

  it('should pass environment variables', async () => {
    const stdoutLines: string[] = [];
    const result = await runProcess({
      command: 'node',
      args: ['-e', 'console.log(process.env.TEST_VAR)'],
      env: { ...process.env, TEST_VAR: 'test-value' },
      onStdoutLine: (line) => stdoutLines.push(line),
    });

    expect(result.exitCode).toBe(0);
    expect(stdoutLines).toEqual(['test-value']);
  });

  describe('timeout handling', () => {
    it('should kill process when timeout is exceeded', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'setTimeout(() => {}, 10000)'],
        timeoutMs: 100,
      });

      expect(result.timedOut).toBe(true);
      expect(result.signal).toBe('SIGTERM');
    });

    it('should not set timedOut when process completes before timeout', async () => {
      const result = await runProcess({
        command: 'echo',
        args: ['quick'],
        timeoutMs: 5000,
      });

      expect(result.timedOut).toBe(false);
      expect(result.exitCode).toBe(0);
    });

    it('should not timeout when timeoutMs is not specified', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'setTimeout(() => {}, 50)'],
      });

      expect(result.timedOut).toBe(false);
      expect(result.exitCode).toBe(0);
    });

    it('should not timeout when timeoutMs is 0', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'setTimeout(() => {}, 50)'],
        timeoutMs: 0,
      });

      expect(result.timedOut).toBe(false);
      expect(result.exitCode).toBe(0);
    });
  });

  describe('stdin input', () => {
    it('should write input to stdin when provided', async () => {
      const stdoutLines: string[] = [];
      const result = await runProcess({
        command: 'node',
        args: [
          '-e',
          'let data = ""; process.stdin.on("data", c => data += c); process.stdin.on("end", () => console.log(data.trim()))',
        ],
        input: 'hello from stdin',
        onStdoutLine: (line) => stdoutLines.push(line),
      });

      expect(result.exitCode).toBe(0);
      expect(stdoutLines).toEqual(['hello from stdin']);
    });

    it('should work with empty input string', async () => {
      const stdoutLines: string[] = [];
      const result = await runProcess({
        command: 'node',
        args: [
          '-e',
          'let data = ""; process.stdin.on("data", c => data += c); process.stdin.on("end", () => console.log("received:", data.length))',
        ],
        input: '',
        onStdoutLine: (line) => stdoutLines.push(line),
      });

      expect(result.exitCode).toBe(0);
      expect(stdoutLines).toEqual(['received: 0']);
    });

    it('should handle multi-line input', async () => {
      const stdoutLines: string[] = [];
      const result = await runProcess({
        command: 'node',
        args: [
          '-e',
          'let data = ""; process.stdin.on("data", c => data += c); process.stdin.on("end", () => console.log(data))',
        ],
        input: 'line1\nline2\nline3',
        onStdoutLine: (line) => stdoutLines.push(line),
      });

      expect(result.exitCode).toBe(0);
      expect(stdoutLines).toEqual(['line1', 'line2', 'line3']);
    });
  });

  describe('stdout and stderr result properties', () => {
    it('should return joined stdout lines in result', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'console.log("line1"); console.log("line2")'],
      });

      expect(result.stdout).toBe('line1\nline2');
    });

    it('should return joined stderr lines in result', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'console.error("err1"); console.error("err2")'],
      });

      expect(result.stderr).toBe('err1\nerr2');
    });

    it('should return empty string for stdout when no output', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', '// no output'],
      });

      expect(result.stdout).toBe('');
    });

    it('should return empty string for stderr when no errors', async () => {
      const result = await runProcess({
        command: 'echo',
        args: ['test'],
      });

      expect(result.stderr).toBe('');
    });
  });

  describe('signal handling', () => {
    it('should report signal when process is killed', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'process.kill(process.pid, "SIGTERM")'],
      });

      // Process terminates with SIGTERM
      expect(result.signal).toBe('SIGTERM');
    });

    it('should return null signal for normal exit', async () => {
      const result = await runProcess({
        command: 'node',
        args: ['-e', 'process.exit(0)'],
      });

      expect(result.signal).toBe(null);
      expect(result.exitCode).toBe(0);
    });
  });
});
