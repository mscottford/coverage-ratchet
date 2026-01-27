import type { CoverageReport } from './types.js';

export interface ThresholdResult {
  /** Whether the coverage threshold is met */
  thresholdMet: boolean;
  /** Current line coverage percentage */
  currentCoverage: number;
  /** Target threshold percentage */
  threshold: number;
  /** Gap between current coverage and threshold (0 if threshold is met) */
  gap: number;
}

/**
 * Checks if the coverage in a report meets the specified threshold.
 *
 * @param report - The coverage report to check
 * @param threshold - The target coverage percentage (0-100)
 * @returns A ThresholdResult with details about the comparison
 */
export const isCoverageThresholdMet = (
  report: CoverageReport,
  threshold: number
): ThresholdResult => {
  const currentCoverage = report.summary.lineCoveragePercent;
  const thresholdMet = currentCoverage >= threshold;
  const gap = thresholdMet ? 0 : threshold - currentCoverage;

  return {
    thresholdMet,
    currentCoverage,
    threshold,
    gap,
  };
};
