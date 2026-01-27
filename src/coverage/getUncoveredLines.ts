import type { CoverageReport } from './types.js';

/**
 * Information about uncovered lines in a single file.
 */
export interface UncoveredFileInfo {
  /** Path to the source file */
  filePath: string;
  /** Array of line numbers that are not covered (sorted ascending) */
  uncoveredLines: number[];
  /** Coverage percentage for this file */
  coveragePercent: number;
}

/**
 * Analyzes a coverage report to find files with uncovered lines.
 *
 * @param report - The coverage report to analyze
 * @returns Array of files with uncovered lines, excluding fully covered files
 */
export const getUncoveredLines = (
  report: CoverageReport
): UncoveredFileInfo[] => {
  const result: UncoveredFileInfo[] = [];

  for (const file of report.files) {
    const uncoveredLines = file.lines
      .filter((line) => line.executionCount === 0)
      .map((line) => line.lineNumber)
      .sort((a, b) => a - b);

    if (uncoveredLines.length > 0) {
      const coveragePercent =
        file.linesFound > 0
          ? Math.round((file.linesHit / file.linesFound) * 100)
          : 0;

      result.push({
        filePath: file.filePath,
        uncoveredLines,
        coveragePercent,
      });
    }
  }

  return result;
};
