import { describe, expect, it } from 'vitest';
import { buildCoveragePrompt } from './buildCoveragePrompt.js';

describe.concurrent('buildCoveragePrompt', () => {
  it('should include base instructions', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.test.ts',
    });

    expect(prompt).toContain('test');
    expect(prompt).toContain('coverage');
  });

  it('should include the coverage summary', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Current coverage: 75%\nTarget: 80%',
      testFilePattern: '**/*.test.ts',
    });

    expect(prompt).toContain('Current coverage: 75%');
    expect(prompt).toContain('Target: 80%');
  });

  it('should include the test file pattern constraint', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.spec.tsx',
    });

    expect(prompt).toContain('**/*.spec.tsx');
  });

  it('should include testing guidelines when provided', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.test.ts',
      testingGuidelines: 'Always use describe blocks. Mock external services.',
    });

    expect(prompt).toContain('Always use describe blocks');
    expect(prompt).toContain('Mock external services');
  });

  it('should not include testing guidelines section when not provided', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.test.ts',
    });

    expect(prompt).not.toContain('Testing Guidelines');
  });

  it('should instruct to focus on uncovered code', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.test.ts',
    });

    expect(prompt.toLowerCase()).toContain('uncovered');
  });

  it('should instruct to only modify test files', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.test.ts',
    });

    expect(prompt.toLowerCase()).toContain('only');
    expect(prompt).toContain('test');
  });

  it('should include instruction to commit changes', () => {
    const prompt = buildCoveragePrompt({
      coverageSummary: 'Coverage: 50%',
      testFilePattern: '**/*.test.ts',
    });

    expect(prompt.toLowerCase()).toContain('commit');
  });
});
