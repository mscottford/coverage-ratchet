import { describe, expect, it } from 'vitest';
import {
  cliOptionsToProjectOptions,
  parseCliOptions,
  validateRequiredOptions,
} from './parseCliOptions.js';

describe.concurrent('parseCliOptions', () => {
  it('should parse --project option', () => {
    const result = parseCliOptions(['run', '--project', '/path/to/project']);
    expect(result.commandInvoked).toBe(true);
    expect(result.options.project).toBe('/path/to/project');
  });

  it('should parse --test-script option', () => {
    const result = parseCliOptions([
      'run',
      '--test-script',
      '/path/to/test.sh',
    ]);
    expect(result.options.testScript).toBe('/path/to/test.sh');
  });

  it('should parse --coverage-report option', () => {
    const result = parseCliOptions([
      'run',
      '--coverage-report',
      '/path/to/lcov.info',
    ]);
    expect(result.options.coverageReport).toBe('/path/to/lcov.info');
  });

  it('should parse --bootstrap-script option', () => {
    const result = parseCliOptions([
      'run',
      '--bootstrap-script',
      '/path/to/bootstrap.sh',
    ]);
    expect(result.options.bootstrapScript).toBe('/path/to/bootstrap.sh');
  });

  it('should parse --coverage-threshold option', () => {
    const result = parseCliOptions(['run', '--coverage-threshold', '80']);
    expect(result.options.coverageThreshold).toBe(80);
  });

  it('should parse --coverage-threshold with decimal', () => {
    const result = parseCliOptions(['run', '--coverage-threshold', '75.5']);
    expect(result.options.coverageThreshold).toBe(75.5);
  });

  it('should parse --testing-guidelines option', () => {
    const result = parseCliOptions([
      'run',
      '--testing-guidelines',
      '/path/to/guidelines.md',
    ]);
    expect(result.options.testingGuidelines).toBe('/path/to/guidelines.md');
  });

  it('should parse --testfile-pattern option', () => {
    const result = parseCliOptions([
      'run',
      '--testfile-pattern',
      '**/*.spec.ts',
    ]);
    expect(result.options.testfilePattern).toBe('**/*.spec.ts');
  });

  it('should have undefined testfile-pattern when not provided', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.testfilePattern).toBeUndefined();
  });

  it('should parse --worktree option', () => {
    const result = parseCliOptions(['run', '--worktree']);
    expect(result.options.worktree).toBe(true);
  });

  it('should parse --no-worktree option', () => {
    const result = parseCliOptions(['run', '--no-worktree']);
    expect(result.options.worktree).toBe(false);
  });

  it('should default worktree to true', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.worktree).toBe(true);
  });

  it('should parse --branch-name option', () => {
    const result = parseCliOptions(['run', '--branch-name', 'my-branch']);
    expect(result.options.branchName).toBe('my-branch');
  });

  it('should default branch-name to coverage-ratchet', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.branchName).toBe('coverage-ratchet');
  });

  it('should parse --continue option', () => {
    const result = parseCliOptions(['run', '--continue']);
    expect(result.options.continue).toBe(true);
  });

  it('should parse --no-continue option', () => {
    const result = parseCliOptions(['run', '--no-continue']);
    expect(result.options.continue).toBe(false);
  });

  it('should default continue to true', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.continue).toBe(true);
  });

  it('should parse --failure-threshold option', () => {
    const result = parseCliOptions(['run', '--failure-threshold', '10']);
    expect(result.options.failureThreshold).toBe(10);
  });

  it('should default failure-threshold to 5', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.failureThreshold).toBe(5);
  });

  it('should parse --create-pull-request option', () => {
    const result = parseCliOptions(['run', '--create-pull-request']);
    expect(result.options.createPullRequest).toBe(true);
  });

  it('should parse --no-create-pull-request option', () => {
    const result = parseCliOptions(['run', '--no-create-pull-request']);
    expect(result.options.createPullRequest).toBe(false);
  });

  it('should default create-pull-request to true', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.createPullRequest).toBe(true);
  });

  it('should parse --interactive option', () => {
    const result = parseCliOptions(['run', '--interactive']);
    expect(result.options.interactive).toBe(true);
  });

  it('should parse --no-interactive option', () => {
    const result = parseCliOptions(['run', '--no-interactive']);
    expect(result.options.interactive).toBe(false);
  });

  it('should default interactive to true', () => {
    const result = parseCliOptions(['run']);
    expect(result.options.interactive).toBe(true);
  });

  it('should parse multiple options together', () => {
    const result = parseCliOptions([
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

    expect(result.commandInvoked).toBe(true);
    expect(result.options.project).toBe('/path/to/project');
    expect(result.options.testScript).toBe('/path/to/test.sh');
    expect(result.options.coverageReport).toBe('/path/to/lcov.info');
    expect(result.options.coverageThreshold).toBe(80);
    expect(result.options.interactive).toBe(false);
  });

  it('should set commandInvoked to false when no command is given', () => {
    const result = parseCliOptions([]);
    expect(result.commandInvoked).toBe(false);
    expect(result.options).toEqual({});
  });

  it('should throw helpful error when options passed without subcommand', () => {
    expect(() => parseCliOptions(['--no-interactive'])).toThrow(
      "A subcommand is required. Use 'coverage-ratchet run [options]' or 'coverage-ratchet --help' for usage."
    );
  });

  it('should throw helpful error when multiple options passed without subcommand', () => {
    expect(() =>
      parseCliOptions(['--project', '/path', '--coverage-threshold', '80'])
    ).toThrow(
      "A subcommand is required. Use 'coverage-ratchet run [options]' or 'coverage-ratchet --help' for usage."
    );
  });

  it('should throw original error when run command used with unknown option', () => {
    expect(() => parseCliOptions(['run', '--unknown-option'])).toThrow(
      "unknown option '--unknown-option'"
    );
  });

  it('should throw error for invalid subcommand', () => {
    expect(() => parseCliOptions(['invalid-command'])).toThrow(
      "unknown command 'invalid-command'"
    );
  });
});

describe('validateRequiredOptions', () => {
  it('should return empty array when all required options are provided', () => {
    const options = {
      project: '/path/to/project',
      testScript: '/path/to/test.sh',
      coverageReport: '/path/to/lcov.info',
      coverageThreshold: 80,
    };
    expect(validateRequiredOptions(options)).toEqual([]);
  });

  it('should return --project when missing', () => {
    const options = {
      testScript: '/path/to/test.sh',
      coverageReport: '/path/to/lcov.info',
      coverageThreshold: 80,
    };
    expect(validateRequiredOptions(options)).toContain('--project');
  });

  it('should return --test-script when missing', () => {
    const options = {
      project: '/path/to/project',
      coverageReport: '/path/to/lcov.info',
      coverageThreshold: 80,
    };
    expect(validateRequiredOptions(options)).toContain('--test-script');
  });

  it('should return --coverage-report when missing', () => {
    const options = {
      project: '/path/to/project',
      testScript: '/path/to/test.sh',
      coverageThreshold: 80,
    };
    expect(validateRequiredOptions(options)).toContain('--coverage-report');
  });

  it('should return --coverage-threshold when missing', () => {
    const options = {
      project: '/path/to/project',
      testScript: '/path/to/test.sh',
      coverageReport: '/path/to/lcov.info',
    };
    expect(validateRequiredOptions(options)).toContain('--coverage-threshold');
  });

  it('should return multiple missing options', () => {
    const options = {};
    const missing = validateRequiredOptions(options);
    expect(missing).toContain('--project');
    expect(missing).toContain('--test-script');
    expect(missing).toContain('--coverage-report');
    expect(missing).toContain('--coverage-threshold');
  });
});

describe('cliOptionsToProjectOptions', () => {
  it('should convert CLI options to ProjectOptions', () => {
    const cliOptions = {
      project: '/path/to/project',
      testScript: '/path/to/test.sh',
      coverageReport: '/path/to/lcov.info',
      bootstrapScript: '/path/to/bootstrap.sh',
      coverageThreshold: 80,
      testingGuidelines: '/path/to/guidelines.md',
      testfilePattern: '**/*.spec.ts',
      worktree: false,
      branchName: 'my-branch',
      continue: false,
      failureThreshold: 10,
      createPullRequest: false,
    };

    const projectOptions = cliOptionsToProjectOptions(cliOptions);

    expect(projectOptions.projectPath).toBe('/path/to/project');
    expect(projectOptions.testScriptPath).toBe('/path/to/test.sh');
    expect(projectOptions.coverageResultsFilePath).toBe('/path/to/lcov.info');
    expect(projectOptions.bootstrapScriptPath).toBe('/path/to/bootstrap.sh');
    expect(projectOptions.coverageThreshold).toBe(80);
    expect(projectOptions.testingGuidelinesPath).toBe('/path/to/guidelines.md');
    expect(projectOptions.testFilePattern).toBe('**/*.spec.ts');
    expect(projectOptions.useWorktree).toBe(false);
    expect(projectOptions.branchName).toBe('my-branch');
    expect(projectOptions.continueExisting).toBe(false);
    expect(projectOptions.failureThreshold).toBe(10);
    expect(projectOptions.createPullRequest).toBe(false);
  });

  it('should use default values for optional fields', () => {
    const cliOptions = {
      project: '/path/to/project',
      testScript: '/path/to/test.sh',
      coverageReport: '/path/to/lcov.info',
      coverageThreshold: 80,
    };

    const projectOptions = cliOptionsToProjectOptions(cliOptions);

    expect(projectOptions.bootstrapScriptPath).toBeUndefined();
    expect(projectOptions.testingGuidelinesPath).toBeUndefined();
    expect(projectOptions.testFilePattern).toBe('**/*.test.ts');
    expect(projectOptions.useWorktree).toBe(true);
    expect(projectOptions.branchName).toBe('coverage-ratchet');
    expect(projectOptions.continueExisting).toBe(true);
    expect(projectOptions.failureThreshold).toBe(5);
    expect(projectOptions.createPullRequest).toBe(true);
  });

  it('should throw error when required options are missing', () => {
    const cliOptions = {
      testScript: '/path/to/test.sh',
    };

    expect(() => cliOptionsToProjectOptions(cliOptions)).toThrow(
      'Required options are missing'
    );
  });
});
