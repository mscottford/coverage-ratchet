import { describe, expect, it } from 'vitest';
import { generateRunSummary } from './generateRunSummary';

describe('generateRunSummary', () => {
  it('should generate summary for successful threshold met run', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 80,
      commits: [
        { hash: 'abc1234567890', message: 'Add tests', coverageAfter: 65 },
        { hash: 'def4567890123', message: 'More tests', coverageAfter: 80 },
      ],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toMatchSnapshot();
  });

  it('should generate summary with PR URL', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [
        { hash: 'abc1234567890', message: 'Add tests', coverageAfter: 75 },
      ],
      success: true,
      terminationReason: 'threshold_met',
      prUrl: 'https://github.com/owner/repo/pull/123',
    });

    expect(summary).toMatchSnapshot();
  });

  it('should generate summary for stopped run with improvements', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 70,
      commits: [
        { hash: 'abc1234567890', message: 'Add tests', coverageAfter: 70 },
      ],
      success: true,
      terminationReason: 'failure_threshold_reached',
    });

    expect(summary).toMatchSnapshot();
  });

  it('should generate summary for failure threshold reached without improvements', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 50,
      commits: [],
      success: false,
      terminationReason: 'failure_threshold_reached',
    });

    expect(summary).toMatchSnapshot();
  });

  it('should generate summary for error termination', () => {
    const summary = generateRunSummary({
      startingCoverage: 50,
      finalCoverage: 50,
      commits: [],
      success: false,
      terminationReason: 'error',
    });

    expect(summary).toMatchSnapshot();
  });

  it('should generate summary when threshold already met', () => {
    const summary = generateRunSummary({
      startingCoverage: 80,
      finalCoverage: 80,
      commits: [],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toMatchSnapshot();
  });

  it('should generate summary with multiple commits showing coverage progress', () => {
    const summary = generateRunSummary({
      startingCoverage: 40,
      finalCoverage: 85,
      commits: [
        { hash: 'commit1hash00', message: 'First batch', coverageAfter: 55 },
        { hash: 'commit2hash00', message: 'Second batch', coverageAfter: 70 },
        { hash: 'commit3hash00', message: 'Third batch', coverageAfter: 85 },
      ],
      success: true,
      terminationReason: 'threshold_met',
    });

    expect(summary).toMatchSnapshot();
  });
});
