import { describe, expect, it } from 'vitest';
import {
  cliOptionsToProjectOptions,
  validateRequiredOptions,
} from './runCommandUtils';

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
