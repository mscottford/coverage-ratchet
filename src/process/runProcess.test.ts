import os from 'node:os';
import { describe, expect, it } from 'vitest';
import { runProcess } from './runProcess.js';

describe.concurrent('runProcess', () => {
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
});
