import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { handleCli, type RunCommandOptions } from './handleCli';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Reads the version from package.json for test verification.
 */
const getExpectedVersion = (): string => {
  const packagePath = join(__dirname, '../../package.json');
  const packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
  return packageJson.version;
};

describe('getExpectedVersion', () => {
  it('should return a valid semver version string', () => {
    const version = getExpectedVersion();
    // Semver pattern: major.minor.patch with optional prerelease/build metadata
    const semverPattern = /^\d+\.\d+\.\d+(-[\w.]+)?(\+[\w.]+)?$/;
    expect(version).toMatch(semverPattern);
  });

  it('should return the same version as package.json', () => {
    const packagePath = join(__dirname, '../../package.json');
    const packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
    const version = getExpectedVersion();
    expect(version).toBe(packageJson.version);
  });
});

// Mock the handleRunCommand module
vi.mock('./run/handleRunCommand', () => ({
  handleRunCommand: vi.fn(),
}));

// Import after mocking
import { handleRunCommand } from './run/handleRunCommand';

describe('handleCli', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * Helper to parse CLI args and capture the options passed to handleRunCommand.
   */
  const parseAndCapture = async (
    args: string[]
  ): Promise<{ called: boolean; options: RunCommandOptions }> => {
    await handleCli(args);

    const mockHandler = handleRunCommand as Mock;
    const called = mockHandler.mock.calls.length > 0;
    const options = called ? mockHandler.mock.calls[0][0] : {};

    return { called, options };
  };

  it('should parse --project option', async () => {
    const result = await parseAndCapture([
      'run',
      '--project',
      '/path/to/project',
    ]);
    expect(result.called).toBe(true);
    expect(result.options.project).toBe('/path/to/project');
  });

  it('should default --project to current working directory', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.project).toBe(process.cwd());
  });

  it('should parse --test-script option', async () => {
    const result = await parseAndCapture([
      'run',
      '--test-script',
      '/path/to/test.sh',
    ]);
    expect(result.options.testScript).toBe('/path/to/test.sh');
  });

  it('should parse --coverage-report option', async () => {
    const result = await parseAndCapture([
      'run',
      '--coverage-report',
      '/path/to/lcov.info',
    ]);
    expect(result.options.coverageReport).toBe('/path/to/lcov.info');
  });

  it('should parse --bootstrap-script option', async () => {
    const result = await parseAndCapture([
      'run',
      '--bootstrap-script',
      '/path/to/bootstrap.sh',
    ]);
    expect(result.options.bootstrapScript).toBe('/path/to/bootstrap.sh');
  });

  it('should parse --coverage-threshold option', async () => {
    const result = await parseAndCapture(['run', '--coverage-threshold', '80']);
    expect(result.options.coverageThreshold).toBe(80);
  });

  it('should parse --coverage-threshold with decimal', async () => {
    const result = await parseAndCapture([
      'run',
      '--coverage-threshold',
      '75.5',
    ]);
    expect(result.options.coverageThreshold).toBe(75.5);
  });

  it('should parse --testing-guidelines option', async () => {
    const result = await parseAndCapture([
      'run',
      '--testing-guidelines',
      '/path/to/guidelines.md',
    ]);
    expect(result.options.testingGuidelines).toBe('/path/to/guidelines.md');
  });

  it('should parse --testfile-pattern option', async () => {
    const result = await parseAndCapture([
      'run',
      '--testfile-pattern',
      '**/*.spec.ts',
    ]);
    expect(result.options.testfilePattern).toBe('**/*.spec.ts');
  });

  it('should have undefined testfile-pattern when not provided', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.testfilePattern).toBeUndefined();
  });

  it('should parse --no-worktree option', async () => {
    const result = await parseAndCapture(['run', '--no-worktree']);
    expect(result.options.worktree).toBe(false);
  });

  it('should default worktree to true', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.worktree).toBe(true);
  });

  it('should parse --branch-name option', async () => {
    const result = await parseAndCapture(['run', '--branch-name', 'my-branch']);
    expect(result.options.branchName).toBe('my-branch');
  });

  it('should default branch-name to coverage-ratchet', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.branchName).toBe('coverage-ratchet');
  });

  it('should parse --no-continue option', async () => {
    const result = await parseAndCapture(['run', '--no-continue']);
    expect(result.options.continue).toBe(false);
  });

  it('should default continue to true', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.continue).toBe(true);
  });

  it('should parse --failure-threshold option', async () => {
    const result = await parseAndCapture(['run', '--failure-threshold', '10']);
    expect(result.options.failureThreshold).toBe(10);
  });

  it('should default failure-threshold to 5', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.failureThreshold).toBe(5);
  });

  it('should parse --no-create-pull-request option', async () => {
    const result = await parseAndCapture(['run', '--no-create-pull-request']);
    expect(result.options.createPullRequest).toBe(false);
  });

  it('should default create-pull-request to true', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.createPullRequest).toBe(true);
  });

  it('should parse --no-interactive option', async () => {
    const result = await parseAndCapture(['run', '--no-interactive']);
    expect(result.options.interactive).toBe(false);
  });

  it('should default interactive to true', async () => {
    const result = await parseAndCapture(['run']);
    expect(result.options.interactive).toBe(true);
  });

  it('should parse multiple options together', async () => {
    const result = await parseAndCapture([
      'run',
      '--project',
      '/path/to/project',
      '--test-script',
      '/path/to/test.sh',
      '--coverage-report',
      '/path/to/lcov.info',
      '--coverage-threshold',
      '80',
      '--no-interactive',
    ]);

    expect(result.called).toBe(true);
    expect(result.options.project).toBe('/path/to/project');
    expect(result.options.testScript).toBe('/path/to/test.sh');
    expect(result.options.coverageReport).toBe('/path/to/lcov.info');
    expect(result.options.coverageThreshold).toBe(80);
    expect(result.options.interactive).toBe(false);
  });

  it('should not call handler when no command is given', async () => {
    const result = await parseAndCapture([]);
    expect(result.called).toBe(false);
  });

  it('should throw helpful error when options passed without subcommand', async () => {
    await expect(handleCli(['--no-interactive'])).rejects.toThrow(
      "A subcommand is required. Use 'coverage-ratchet run [options]' or 'coverage-ratchet --help' for usage."
    );
    expect(handleRunCommand).not.toHaveBeenCalled();
  });

  it('should throw helpful error when multiple options passed without subcommand', async () => {
    await expect(
      handleCli(['--project', '/path', '--coverage-threshold', '80'])
    ).rejects.toThrow(
      "A subcommand is required. Use 'coverage-ratchet run [options]' or 'coverage-ratchet --help' for usage."
    );
    expect(handleRunCommand).not.toHaveBeenCalled();
  });

  it('should throw original error when run command used with unknown option', async () => {
    await expect(handleCli(['run', '--unknown-option'])).rejects.toThrow(
      "unknown option '--unknown-option'"
    );
    expect(handleRunCommand).not.toHaveBeenCalled();
  });

  it('should throw error for invalid subcommand', async () => {
    await expect(handleCli(['invalid-command'])).rejects.toThrow(
      "unknown command 'invalid-command'"
    );
    expect(handleRunCommand).not.toHaveBeenCalled();
  });

  describe('--version flag', () => {
    it('should output the version from package.json', async () => {
      const expectedVersion = getExpectedVersion();
      let capturedOutput = '';

      vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
        capturedOutput += chunk;
        return true;
      });

      try {
        await handleCli(['--version']);
      } finally {
        (process.stdout.write as Mock).mockRestore();
      }

      expect(capturedOutput.trim()).toBe(expectedVersion);
    });

    it('should not call handler when --version is passed', async () => {
      vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

      try {
        await handleCli(['--version']);
      } finally {
        (process.stdout.write as Mock).mockRestore();
      }

      expect(handleRunCommand).not.toHaveBeenCalled();
    });

    it('should handle -V short flag for version', async () => {
      const expectedVersion = getExpectedVersion();
      let capturedOutput = '';

      vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
        capturedOutput += chunk;
        return true;
      });

      try {
        await handleCli(['-V']);
      } finally {
        (process.stdout.write as Mock).mockRestore();
      }

      expect(capturedOutput.trim()).toBe(expectedVersion);
    });
  });
});
