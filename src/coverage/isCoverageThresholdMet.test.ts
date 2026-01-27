import { describe, expect, it } from 'vitest';
import { isCoverageThresholdMet } from './isCoverageThresholdMet.js';
import type { CoverageReport } from './types.js';

describe.concurrent('isCoverageThresholdMet', () => {
  const createReport = (lineCoveragePercent: number): CoverageReport => ({
    files: [],
    summary: {
      totalLinesFound: 100,
      totalLinesHit: lineCoveragePercent,
      totalBranchesFound: 0,
      totalBranchesHit: 0,
      lineCoveragePercent,
      branchCoveragePercent: null,
    },
  });

  it('should return true when coverage equals threshold', () => {
    const report = createReport(80);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.thresholdMet).toBe(true);
  });

  it('should return true when coverage exceeds threshold', () => {
    const report = createReport(85);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.thresholdMet).toBe(true);
  });

  it('should return false when coverage is below threshold', () => {
    const report = createReport(75);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.thresholdMet).toBe(false);
  });

  it('should return the current coverage percentage', () => {
    const report = createReport(75.5);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.currentCoverage).toBe(75.5);
  });

  it('should return the threshold percentage', () => {
    const report = createReport(75);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.threshold).toBe(80);
  });

  it('should return the gap when below threshold', () => {
    const report = createReport(75);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.gap).toBe(5);
  });

  it('should return zero gap when at or above threshold', () => {
    const report = createReport(85);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.gap).toBe(0);
  });

  it('should handle 0% threshold', () => {
    const report = createReport(0);

    const result = isCoverageThresholdMet(report, 0);

    expect(result.thresholdMet).toBe(true);
  });

  it('should handle 100% threshold', () => {
    const report = createReport(100);

    const result = isCoverageThresholdMet(report, 100);

    expect(result.thresholdMet).toBe(true);
  });

  it('should handle decimal thresholds', () => {
    const report = createReport(75.5);

    const result = isCoverageThresholdMet(report, 75.5);

    expect(result.thresholdMet).toBe(true);
  });

  it('should calculate gap with decimal precision', () => {
    const report = createReport(75.25);

    const result = isCoverageThresholdMet(report, 80);

    expect(result.gap).toBeCloseTo(4.75, 2);
  });
});
