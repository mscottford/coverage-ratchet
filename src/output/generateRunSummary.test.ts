import { describe, expect, it } from 'vitest';
import { generateRunSummary } from './generateRunSummary.js';

describe.concurrent('generateRunSummary', () => {
  it('should show starting coverage', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toContain('50%');
  });

  it('should show ending coverage', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toContain('75%');
  });

  it('should list commits made', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [
        { hash: 'abc123', message: 'Add tests', coverageAfter: 60 },
        { hash: 'def456', message: 'More tests', coverageAfter: 75 },
      ],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toContain('abc123');
    expect(summary).toContain('def456');
  });

  it('should show PR URL when provided', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
      prUrl: 'https://github.com/owner/repo/pull/123',
    });

    expect(summary).toContain('https://github.com/owner/repo/pull/123');
  });

  it('should indicate success when threshold met', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 80,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary.toLowerCase()).toMatch(/success|threshold.*met|complete/);
  });

  it('should indicate failure when threshold not reached', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 65,
      commits: [],
      success: false,
      terminationReason: 'failure_threshold_reached',
    });

    expect(summary.toLowerCase()).toMatch(/fail|stop|unable/);
  });

  it('should show improvement amount', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toContain('25');
  });

  it('should handle no commits gracefully', () => {
    const summary = generateRunSummary({
      startingCoverage: 80,
      finalCoverage: 80,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toBeDefined();
    expect(summary.length).toBeGreaterThan(0);
  });
});
