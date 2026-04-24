import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunCommandOptions } from '~/cli/run/index';
import { collectRunCommandCliInputs } from './collectRunCommandCliInputs';

// Mock @clack/prompts
const mockLogError = vi.fn();
vi.mock('@clack/prompts', () => ({
  log: {
    error: (msg: string) => mockLogError(msg),
  },
}));

// Mock process.exit
const mockExit = vi.fn();

describe('collectRunCommandCliInputs', () => {
  const originalExit = process.exit;

  beforeEach(() => {
    vi.resetAllMocks();
    // Replace process.exit with a mock that throws to stop execution
    process.exit = mockExit.mockImplementation((code?: number) => {
      throw new Error(`process.exit called with code ${code}`);
    }) as never;
  });

  afterEach(() => {
    process.exit = originalExit;
    vi.restoreAllMocks();
  });

  describe('when all required options are provided', () => {
    it('should return ProjectOptions with all values mapped correctly', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        testScript: '/path/to/test.sh',
        coverageReport: '/path/to/lcov.info',
        coverageThreshold: 80,
        bootstrapScript: '/path/to/bootstrap.sh',
        testingGuidelines: '/path/to/guidelines.md',
        testfilePattern: '**/*.spec.ts',
        worktree: false,
        branchName: 'my-branch',
        continue: false,
        failureThreshold: 10,
        testTimeout: 10,
        claudeTimeout: 30,
        createPullRequest: false,
        commitAuthorName: 'Test Author',
        commitAuthorEmail: 'test@example.com',
        additionalAllowedTools: ['Bash(npm run lint)'],
        logFile: '/path/to/log.txt',
      };

      const result = collectRunCommandCliInputs(options);

      expect(result.projectPath).toBe('/path/to/project');
      expect(result.testScriptPath).toBe('/path/to/test.sh');
      expect(result.coverageResultsFilePath).toBe('/path/to/lcov.info');
      expect(result.coverageThreshold).toBe(80);
      expect(result.bootstrapScriptPath).toBe('/path/to/bootstrap.sh');
      expect(result.testingGuidelinesPath).toBe('/path/to/guidelines.md');
      expect(result.testFilePattern).toBe('**/*.spec.ts');
      expect(result.useWorktree).toBe(false);
      expect(result.branchName).toBe('my-branch');
      expect(result.continueExisting).toBe(false);
      expect(result.failureThreshold).toBe(10);
      expect(result.testTimeoutMinutes).toBe(10);
      expect(result.claudeTimeoutMinutes).toBe(30);
      expect(result.createPullRequest).toBe(false);
      expect(result.commitAuthorName).toBe('Test Author');
      expect(result.commitAuthorEmail).toBe('test@example.com');
      expect(result.additionalAllowedTools).toEqual(['Bash(npm run lint)']);
      expect(result.logFilePath).toBe('/path/to/log.txt');
    });

    it('should use default values for optional fields when not provided', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        testScript: '/path/to/test.sh',
        coverageReport: '/path/to/lcov.info',
        coverageThreshold: 80,
      };

      const result = collectRunCommandCliInputs(options);

      expect(result.testFilePattern).toBe('**/*.test.ts');
      expect(result.useWorktree).toBe(true);
      expect(result.branchName).toBe('coverage-ratchet');
      expect(result.continueExisting).toBe(true);
      expect(result.failureThreshold).toBe(5);
      expect(result.testTimeoutMinutes).toBe(5);
      expect(result.claudeTimeoutMinutes).toBe(20);
      expect(result.createPullRequest).toBe(true);
      expect(result.commitAuthorName).toBe('Coverage Ratchet');
      expect(result.commitAuthorEmail).toBe(
        'coverage-ratchet@users.noreply.github.com'
      );
    });

    it('should not call process.exit', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        testScript: '/path/to/test.sh',
        coverageReport: '/path/to/lcov.info',
        coverageThreshold: 80,
      };

      collectRunCommandCliInputs(options);

      expect(mockExit).not.toHaveBeenCalled();
    });

    it('should not log any errors', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        testScript: '/path/to/test.sh',
        coverageReport: '/path/to/lcov.info',
        coverageThreshold: 80,
      };

      collectRunCommandCliInputs(options);

      expect(mockLogError).not.toHaveBeenCalled();
    });
  });

  describe('when required options are missing', () => {
    it('should log error and exit when --project is missing', () => {
      const options: RunCommandOptions = {
        testScript: '/path/to/test.sh',
        coverageReport: '/path/to/lcov.info',
        coverageThreshold: 80,
      };

      expect(() => collectRunCommandCliInputs(options)).toThrow(
        'process.exit called with code 1'
      );
      expect(mockLogError).toHaveBeenCalledTimes(1);
      expect(mockLogError).toHaveBeenCalledWith(
        expect.stringContaining('--project')
      );
      expect(mockExit).toHaveBeenCalledWith(1);
    });

    it('should log error and exit when --test-script is missing', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        coverageReport: '/path/to/lcov.info',
        coverageThreshold: 80,
      };

      expect(() => collectRunCommandCliInputs(options)).toThrow(
        'process.exit called with code 1'
      );
      expect(mockLogError).toHaveBeenCalledWith(
        expect.stringContaining('--test-script')
      );
    });

    it('should log error and exit when --coverage-report is missing', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        testScript: '/path/to/test.sh',
        coverageThreshold: 80,
      };

      expect(() => collectRunCommandCliInputs(options)).toThrow(
        'process.exit called with code 1'
      );
      expect(mockLogError).toHaveBeenCalledWith(
        expect.stringContaining('--coverage-report')
      );
    });

    it('should log error and exit when --coverage-threshold is missing', () => {
      const options: RunCommandOptions = {
        project: '/path/to/project',
        testScript: '/path/to/test.sh',
        coverageReport: '/path/to/lcov.info',
      };

      expect(() => collectRunCommandCliInputs(options)).toThrow(
        'process.exit called with code 1'
      );
      expect(mockLogError).toHaveBeenCalledWith(
        expect.stringContaining('--coverage-threshold')
      );
    });

    it('should list all missing options when multiple are missing', () => {
      const options: RunCommandOptions = {};

      expect(() => collectRunCommandCliInputs(options)).toThrow(
        'process.exit called with code 1'
      );
      expect(mockLogError).toHaveBeenCalledTimes(1);
      const errorMessage = mockLogError.mock.calls[0][0];
      expect(errorMessage).toContain('--project');
      expect(errorMessage).toContain('--test-script');
      expect(errorMessage).toContain('--coverage-report');
      expect(errorMessage).toContain('--coverage-threshold');
    });

    it('should include helpful message about non-interactive mode', () => {
      const options: RunCommandOptions = {};

      expect(() => collectRunCommandCliInputs(options)).toThrow(
        'process.exit called with code 1'
      );
      const errorMessage = mockLogError.mock.calls[0][0];
      expect(errorMessage).toContain('non-interactive mode');
      expect(errorMessage).toContain('--help');
    });
  });
});
