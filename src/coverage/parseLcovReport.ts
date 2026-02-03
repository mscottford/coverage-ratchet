import type {
  CoverageReport,
  CoverageSummary,
  FileCoverage,
  LineCoverage,
} from './types';

/**
 * Calculates coverage percentage, rounded to 2 decimal places.
 * Returns 0 for lines (always have a percentage) or null for branches (optional).
 */
const calculatePercent = (
  hit: number,
  found: number,
  defaultValue: number | null
): number | null => {
  if (found === 0) {
    return defaultValue;
  }
  return Math.round((hit / found) * 100 * 100) / 100;
};

/**
 * Mapping of LCOV prefixes to their corresponding FileCoverage numeric field.
 */
const numericFieldsByPrefix: Record<string, keyof FileCoverage> = {
  LF: 'linesFound',
  LH: 'linesHit',
  BRF: 'branchesFound',
  BRH: 'branchesHit',
};

/**
 * Parses a numeric field line (e.g., "LF:10") and updates the file coverage.
 * Returns true if the line was a numeric field, false otherwise.
 */
const parseNumericField = (line: string, file: FileCoverage): boolean => {
  const colonIndex = line.indexOf(':');
  if (colonIndex === -1) {
    return false;
  }

  const prefix = line.slice(0, colonIndex);
  const field = numericFieldsByPrefix[prefix];
  if (!field) {
    return false;
  }

  (file[field] as number) = Number.parseInt(line.slice(colonIndex + 1), 10);
  return true;
};

/**
 * Parses an LCOV format coverage report string into a structured CoverageReport.
 *
 * LCOV format reference:
 * @see https://github.com/linux-test-project/lcov/blob/master/man/geninfo.1
 * - SF:<path> - Source file path
 * - DA:<line>,<count> - Line data (line number, execution count)
 * - LF:<count> - Lines found (total coverable lines)
 * - LH:<count> - Lines hit (lines executed at least once)
 * - BRF:<count> - Branches found
 * - BRH:<count> - Branches hit
 * - end_of_record - End of file record
 */
export const parseLcovReport = (content: string): CoverageReport => {
  const files: FileCoverage[] = [];
  const lines = content.split(/\r?\n/);

  let currentFile: FileCoverage | null = null;

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith('SF:')) {
      // Start a new file record
      currentFile = {
        filePath: trimmedLine.slice(3),
        lines: [],
        linesFound: 0,
        linesHit: 0,
        branchesFound: 0,
        branchesHit: 0,
      };
    } else if (trimmedLine.startsWith('DA:') && currentFile) {
      // Line data: DA:<line>,<execution_count>
      const [lineNum, execCount] = trimmedLine.slice(3).split(',');
      const lineCoverage: LineCoverage = {
        lineNumber: Number.parseInt(lineNum, 10),
        executionCount: Number.parseInt(execCount, 10),
      };
      currentFile.lines.push(lineCoverage);
    } else if (trimmedLine === 'end_of_record' && currentFile) {
      // End of file record - add to files array
      files.push(currentFile);
      currentFile = null;
    } else if (currentFile) {
      // Try to parse as numeric field (LF, LH, BRF, BRH)
      parseNumericField(trimmedLine, currentFile);
    }
  }

  const summary = calculateSummary(files);

  return { files, summary };
};

const calculateSummary = (files: FileCoverage[]): CoverageSummary => {
  const totals = files.reduce(
    (acc, file) => ({
      linesFound: acc.linesFound + file.linesFound,
      linesHit: acc.linesHit + file.linesHit,
      branchesFound: acc.branchesFound + file.branchesFound,
      branchesHit: acc.branchesHit + file.branchesHit,
    }),
    { linesFound: 0, linesHit: 0, branchesFound: 0, branchesHit: 0 }
  );

  return {
    totalLinesFound: totals.linesFound,
    totalLinesHit: totals.linesHit,
    totalBranchesFound: totals.branchesFound,
    totalBranchesHit: totals.branchesHit,
    lineCoveragePercent:
      calculatePercent(totals.linesHit, totals.linesFound, 0) ?? 0,
    branchCoveragePercent: calculatePercent(
      totals.branchesHit,
      totals.branchesFound,
      null
    ),
  };
};
