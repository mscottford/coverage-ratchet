import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initFileLogger,
  logCommand,
  logCommandComplete,
  logStderr,
  logStdout,
  logToFile,
} from './fileLogger.js';

const mockWriteFileSync = vi.fn();
const mockAppendFileSync = vi.fn();

vi.mock('node:fs', () => ({
  writeFileSync: (path: string, content: string) =>
    mockWriteFileSync(path, content),
  appendFileSync: (path: string, content: string) =>
    mockAppendFileSync(path, content),
}));

describe('fileLogger', () => {
  beforeEach(() => {
    mockWriteFileSync.mockReset();
    mockAppendFileSync.mockReset();
    // Reset the logger state before each test
    initFileLogger(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initFileLogger', () => {
    it('should create log file with header when path is provided', () => {
      initFileLogger('/tmp/test.log');

      expect(mockWriteFileSync).toHaveBeenCalledTimes(1);
      expect(mockWriteFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        expect.stringContaining('=== Coverage Ratchet Log -')
      );
    });

    it('should include ISO timestamp in header', () => {
      initFileLogger('/tmp/test.log');

      const headerContent = mockWriteFileSync.mock.calls[0][1];
      // Check that the header contains a valid ISO timestamp pattern
      expect(headerContent).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should not create log file when path is undefined', () => {
      initFileLogger(undefined);

      expect(mockWriteFileSync).not.toHaveBeenCalled();
    });

    it('should disable logging when called with undefined after being enabled', () => {
      initFileLogger('/tmp/test.log');
      mockWriteFileSync.mockReset();
      mockAppendFileSync.mockReset();

      initFileLogger(undefined);
      logToFile('test message');

      expect(mockAppendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('logToFile', () => {
    it('should append timestamped message when logging is enabled', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logToFile('Test message');

      expect(mockAppendFileSync).toHaveBeenCalledTimes(1);
      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        expect.stringContaining('Test message')
      );
    });

    it('should include timestamp in log message', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logToFile('Test message');

      const logContent = mockAppendFileSync.mock.calls[0][1];
      expect(logContent).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should end message with newline', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logToFile('Test message');

      const logContent = mockAppendFileSync.mock.calls[0][1];
      expect(logContent).toMatch(/\n$/);
    });

    it('should not append when logging is disabled', () => {
      logToFile('Test message');

      expect(mockAppendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('logCommand', () => {
    it('should append command header when logging is enabled', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommand('npm', ['test']);

      expect(mockAppendFileSync).toHaveBeenCalledTimes(1);
      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        expect.stringContaining('=== RUNNING: npm test ===')
      );
    });

    it('should handle command without args', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommand('ls');

      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        expect.stringContaining('=== RUNNING: ls ===')
      );
    });

    it('should handle command with multiple args', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommand('git', ['commit', '-m', 'message']);

      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        expect.stringContaining('=== RUNNING: git commit -m message ===')
      );
    });

    it('should include timestamp in command log', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommand('npm', ['test']);

      const logContent = mockAppendFileSync.mock.calls[0][1];
      expect(logContent).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should not append when logging is disabled', () => {
      logCommand('npm', ['test']);

      expect(mockAppendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('logStdout', () => {
    it('should append stdout line with prefix when logging is enabled', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logStdout('output line');

      expect(mockAppendFileSync).toHaveBeenCalledTimes(1);
      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        '  [stdout] output line\n'
      );
    });

    it('should not append when logging is disabled', () => {
      logStdout('output line');

      expect(mockAppendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('logStderr', () => {
    it('should append stderr line with prefix when logging is enabled', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logStderr('error line');

      expect(mockAppendFileSync).toHaveBeenCalledTimes(1);
      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        '  [stderr] error line\n'
      );
    });

    it('should not append when logging is disabled', () => {
      logStderr('error line');

      expect(mockAppendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('logCommandComplete', () => {
    it('should append exit code when logging is enabled', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommandComplete(0);

      expect(mockAppendFileSync).toHaveBeenCalledTimes(1);
      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        '  [exit] code=0\n'
      );
    });

    it('should handle non-zero exit code', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommandComplete(1);

      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        '  [exit] code=1\n'
      );
    });

    it('should handle null exit code', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommandComplete(null);

      expect(mockAppendFileSync).toHaveBeenCalledWith(
        '/tmp/test.log',
        '  [exit] code=null\n'
      );
    });

    it('should not append when logging is disabled', () => {
      logCommandComplete(0);

      expect(mockAppendFileSync).not.toHaveBeenCalled();
    });
  });

  describe('integration', () => {
    it('should log a complete command execution flow', () => {
      initFileLogger('/tmp/test.log');
      mockAppendFileSync.mockReset();

      logCommand('npm', ['test']);
      logStdout('PASS src/test.ts');
      logStderr('Warning: deprecated API');
      logStdout('All tests passed');
      logCommandComplete(0);

      expect(mockAppendFileSync).toHaveBeenCalledTimes(5);

      // Verify order and content
      const calls = mockAppendFileSync.mock.calls;
      expect(calls[0][1]).toContain('RUNNING: npm test');
      expect(calls[1][1]).toContain('[stdout] PASS src/test.ts');
      expect(calls[2][1]).toContain('[stderr] Warning: deprecated API');
      expect(calls[3][1]).toContain('[stdout] All tests passed');
      expect(calls[4][1]).toContain('[exit] code=0');
    });
  });
});
