import { describe, expect, it } from 'vitest';
import { buildCoveragePrompt } from './buildCoveragePrompt.js';

const defaultOptions = {
  coverageSummary: 'Coverage: 50%',
  testFilePattern: '**/*.test.ts',
  testScriptPath: './scripts/test.sh',
};

describe.concurrent('buildCoveragePrompt', () => {
  it('should include base instructions', () => {
    const prompt = buildCoveragePrompt(defaultOptions);

    expect(prompt).toContain('test');
    expect(prompt).toContain('coverage');
  });

  it('should include the coverage summary', () => {
    const prompt = buildCoveragePrompt({
      ...defaultOptions,
      coverageSummary: 'Current coverage: 75%\nTarget: 80%',
    });

    expect(prompt).toContain('Current coverage: 75%');
    expect(prompt).toContain('Target: 80%');
  });

  it('should include the test file pattern constraint', () => {
    const prompt = buildCoveragePrompt({
      ...defaultOptions,
      testFilePattern: '**/*.spec.tsx',
    });

    expect(prompt).toContain('**/*.spec.tsx');
  });

  it('should include testing guidelines when provided', () => {
    const prompt = buildCoveragePrompt({
      ...defaultOptions,
      testingGuidelines: 'Always use describe blocks. Mock external services.',
    });

    expect(prompt).toContain('Always use describe blocks');
    expect(prompt).toContain('Mock external services');
  });

  it('should not include testing guidelines section when not provided', () => {
    const prompt = buildCoveragePrompt(defaultOptions);

    expect(prompt).not.toContain('Testing Guidelines');
  });

  it('should instruct to focus on uncovered code', () => {
    const prompt = buildCoveragePrompt(defaultOptions);

    expect(prompt.toLowerCase()).toContain('uncovered');
  });

  it('should instruct to only modify test files', () => {
    const prompt = buildCoveragePrompt(defaultOptions);

    expect(prompt.toLowerCase()).toContain('only');
    expect(prompt).toContain('test');
  });

  it('should include instruction to stop after single file', () => {
    const prompt = buildCoveragePrompt(defaultOptions);

    expect(prompt.toLowerCase()).toContain('single test file');
    expect(prompt.toLowerCase()).toContain('stop');
  });

  describe('test execution section', () => {
    it('should include the test script path', () => {
      const prompt = buildCoveragePrompt({
        ...defaultOptions,
        testScriptPath: './run-tests.sh',
      });

      expect(prompt).toContain('./run-tests.sh');
      expect(prompt).toContain('Run the test script');
    });

    it('should include bootstrap script when provided', () => {
      const prompt = buildCoveragePrompt({
        ...defaultOptions,
        bootstrapScriptPath: './bootstrap.sh',
      });

      expect(prompt).toContain('./bootstrap.sh');
      expect(prompt).toContain('set up the environment');
    });

    it('should not include bootstrap script section when not provided', () => {
      const prompt = buildCoveragePrompt(defaultOptions);

      expect(prompt).not.toContain('set up the environment');
    });

    it('should instruct to run tests and fix failures', () => {
      const prompt = buildCoveragePrompt(defaultOptions);

      expect(prompt).toContain('run the test script');
      expect(prompt).toContain('fix them');
    });
  });
});
