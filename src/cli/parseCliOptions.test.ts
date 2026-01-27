import { describe, expect, it } from 'vitest';
import {
  cliOptionsToProjectOptions,
  parseCliOptions,
  validateRequiredOptions,
} from './parseCliOptions.js';

describe.concurrent('parseCliOptions', () => {
  it('should parse --project option', () => {
    const options = parseCliOptions(['--project', '/path/to/project']);
    expect(options.project).toBe('/path/to/project');
  });

  it('should parse --test-script option', () => {
    const options = parseCliOptions(['--test-script', '/path/to/test.sh']);
    expect(options.testScript).toBe('/path/to/test.sh');
  });

  it('should parse --coverage-report option', () => {
    const options = parseCliOptions([
      '--coverage-report',
      '/path/to/lcov.info',
    ]);
    expect(options.coverageReport).toBe('/path/to/lcov.info');
  });

  it('should parse --bootstrap-script option', () => {
    const options = parseCliOptions([
      '--bootstrap-script',
      '/path/to/bootstrap.sh',
    ]);
    expect(options.bootstrapScript).toBe('/path/to/bootstrap.sh');
  });

  it('should parse --coverage-threshold option', () => {
    const options = parseCliOptions(['--coverage-threshold', '80']);
    expect(options.coverageThreshold).toBe(80);
  });

  it('should parse --coverage-threshold with decimal', () => {
    const options = parseCliOptions(['--coverage-threshold', '75.5']);
    expect(options.coverageThreshold).toBe(75.5);
  });

  it('should parse --testing-guidelines option', () => {
    const options = parseCliOptions([
      '--testing-guidelines',
      '/path/to/guidelines.md',
    ]);
    expect(options.testingGuidelines).toBe('/path/to/guidelines.md');
  });

  it('should parse --testfile-pattern option', () => {
    const options = parseCliOptions(['--testfile-pattern', '**/*.spec.ts']);
    expect(options.testfilePattern).toBe('**/*.spec.ts');
  });

  it('should default testfile-pattern to **/*.test.ts', () => {
    const options = parseCliOptions([]);
    expect(options.testfilePattern).toBe('**/*.test.ts');
  });

  it('should parse --worktree option', () => {
    const options = parseCliOptions(['--worktree']);
    expect(options.worktree).toBe(true);
  });

  it('should parse --no-worktree option', () => {
    const options = parseCliOptions(['--no-worktree']);
    expect(options.worktree).toBe(false);
  });

  it('should default worktree to true', () => {
    const options = parseCliOptions([]);
    expect(options.worktree).toBe(true);
  });

  it('should parse --branch-name option', () => {
    const options = parseCliOptions(['--branch-name', 'my-branch']);
    expect(options.branchName).toBe('my-branch');
  });

  it('should default branch-name to coverage-ratchet', () => {
    const options = parseCliOptions([]);
    expect(options.branchName).toBe('coverage-ratchet');
  });

  it('should parse --continue option', () => {
    const options = parseCliOptions(['--continue']);
    expect(options.continue).toBe(true);
  });

  it('should parse --no-continue option', () => {
    const options = parseCliOptions(['--no-continue']);
    expect(options.continue).toBe(false);
  });

  it('should default continue to true', () => {
    const options = parseCliOptions([]);
    expect(options.continue).toBe(true);
  });

  it('should parse --failure-threshold option', () => {
    const options = parseCliOptions(['--failure-threshold', '10']);
    expect(options.failureThreshold).toBe(10);
  });

  it('should have undefined failure-threshold when not provided', () => {
    const options = parseCliOptions([]);
    expect(options.failureThreshold).toBeUndefined();
  });

  it('should parse --create-pull-request option', () => {
    const options = parseCliOptions(['--create-pull-request']);
    expect(options.createPullRequest).toBe(true);
  });

  it('should parse --no-create-pull-request option', () => {
    const options = parseCliOptions(['--no-create-pull-request']);
    expect(options.createPullRequest).toBe(false);
  });

  it('should default create-pull-request to true', () => {
    const options = parseCliOptions([]);
    expect(options.createPullRequest).toBe(true);
  });

  it('should parse --interactive option', () => {
    const options = parseCliOptions(['--interactive']);
    expect(options.interactive).toBe(true);
  });

  it('should parse --no-interactive option', () => {
    const options = parseCliOptions(['--no-interactive']);
    expect(options.interactive).toBe(false);
  });

  it('should default interactive to true', () => {
    const options = parseCliOptions([]);
    expect(options.interactive).toBe(true);
  });

  it('should parse multiple options together', () => {
    const options = parseCliOptions([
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

    expect(options.project).toBe('/path/to/project');
    expect(options.testScript).toBe('/path/to/test.sh');
    expect(options.coverageReport).toBe('/path/to/lcov.info');
    expect(options.coverageThreshold).toBe(80);
    expect(options.interactive).toBe(false);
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
