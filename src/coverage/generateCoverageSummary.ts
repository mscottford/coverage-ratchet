import type { CoverageReport } from './types.js';
import { getUncoveredLines } from './getUncoveredLines.js';

const MAX_FILES_TO_SHOW = 10;
const MAX_LINES_PER_FILE = 20;

/**
 * Generates a human-readable coverage summary suitable for Claude prompts.
 *
 * @param report - The coverage report to summarize
 * @param threshold - The target coverage percentage
 * @returns A formatted string summary of the coverage status
 */
export const generateCoverageSummary = (
  report: CoverageReport,
  threshold: number
): string => {
  const { lineCoveragePercent } = report.summary;
  const thresholdMet = lineCoveragePercent >= threshold;
  const gap = thresholdMet ? 0 : threshold - lineCoveragePercent;

  const lines: string[] = [];

  // Overall status
  lines.push('## Coverage Summary');
  lines.push('');
  lines.push(`Current coverage: ${lineCoveragePercent}%`);
  lines.push(`Target threshold: ${threshold}%`);

  if (thresholdMet) {
    lines.push('Status: Coverage threshold MET ✓');
  } else {
    lines.push(`Status: ${gap} percentage points below threshold`);
    lines.push(`Gap to close: ${gap}%`);
  }

  // Get files with uncovered lines, sorted by coverage (lowest first)
  const filesWithGaps = getUncoveredLines(report).sort(
    (a, b) => a.coveragePercent - b.coveragePercent
  );

  if (filesWithGaps.length === 0) {
    lines.push('');
    lines.push('All files have full coverage.');
    return lines.join('\n');
  }

  // Also create a sorted list of all files by coverage percentage
  const filesByLowestCoverage = report.files
    .map((file) => ({
      filePath: file.filePath,
      coveragePercent:
        file.linesFound > 0
          ? Math.round((file.linesHit / file.linesFound) * 100)
          : 100,
      linesFound: file.linesFound,
      linesHit: file.linesHit,
    }))
    .sort((a, b) => a.coveragePercent - b.coveragePercent);

  lines.push('');
  lines.push('## Files with Lowest Coverage');
  lines.push('');

  const filesToShow = filesByLowestCoverage.slice(0, MAX_FILES_TO_SHOW);

  for (const file of filesToShow) {
    lines.push(
      `- ${file.filePath}: ${file.coveragePercent}% (${file.linesHit}/${file.linesFound} lines)`
    );

    // Find uncovered lines for this file
    const fileGap = filesWithGaps.find((f) => f.filePath === file.filePath);
    if (fileGap && fileGap.uncoveredLines.length > 0) {
      const linesToShow = fileGap.uncoveredLines.slice(0, MAX_LINES_PER_FILE);
      const hasMore = fileGap.uncoveredLines.length > MAX_LINES_PER_FILE;
      const lineList = linesToShow.join(', ');
      const suffix = hasMore
        ? ` ... and ${fileGap.uncoveredLines.length - MAX_LINES_PER_FILE} more`
        : '';
      lines.push(`  Uncovered lines: ${lineList}${suffix}`);
    }
  }

  if (filesByLowestCoverage.length > MAX_FILES_TO_SHOW) {
    lines.push('');
    lines.push(
      `... and ${filesByLowestCoverage.length - MAX_FILES_TO_SHOW} more files with coverage gaps.`
    );
  }

  return lines.join('\n');
};
