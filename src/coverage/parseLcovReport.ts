import type {
  CoverageReport,
  CoverageSummary,
  FileCoverage,
  LineCoverage,
} from './types';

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

  let currentFile: Partial<FileCoverage> | null = null;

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
      currentFile.lines?.push(lineCoverage);
    } else if (trimmedLine.startsWith('LF:') && currentFile) {
      // Lines found
      currentFile.linesFound = Number.parseInt(trimmedLine.slice(3), 10);
    } else if (trimmedLine.startsWith('LH:') && currentFile) {
      // Lines hit
      currentFile.linesHit = Number.parseInt(trimmedLine.slice(3), 10);
    } else if (trimmedLine.startsWith('BRF:') && currentFile) {
      // Branches found
      currentFile.branchesFound = Number.parseInt(trimmedLine.slice(4), 10);
    } else if (trimmedLine.startsWith('BRH:') && currentFile) {
      // Branches hit
      currentFile.branchesHit = Number.parseInt(trimmedLine.slice(4), 10);
    } else if (trimmedLine === 'end_of_record' && currentFile) {
      // End of file record - add to files array
      files.push(currentFile as FileCoverage);
      currentFile = null;
    }
  }

  const summary = calculateSummary(files);

  return { files, summary };
};

const calculateSummary = (files: FileCoverage[]): CoverageSummary => {
  let totalLinesFound = 0;
  let totalLinesHit = 0;
  let totalBranchesFound = 0;
  let totalBranchesHit = 0;

  for (const file of files) {
    totalLinesFound += file.linesFound;
    totalLinesHit += file.linesHit;
    totalBranchesFound += file.branchesFound;
    totalBranchesHit += file.branchesHit;
  }

  const lineCoveragePercent =
    totalLinesFound > 0
      ? Math.round((totalLinesHit / totalLinesFound) * 100 * 100) / 100
      : 0;

  const branchCoveragePercent =
    totalBranchesFound > 0
      ? Math.round((totalBranchesHit / totalBranchesFound) * 100 * 100) / 100
      : null;

  return {
    totalLinesFound,
    totalLinesHit,
    totalBranchesFound,
    totalBranchesHit,
    lineCoveragePercent,
    branchCoveragePercent,
  };
};
