/**
 * Coverage data for a single line in a source file.
 */
export interface LineCoverage {
  /** Line number (1-based) */
  lineNumber: number;
  /** Number of times this line was executed */
  executionCount: number;
}

/**
 * Coverage data for a single source file.
 */
export interface FileCoverage {
  /** Path to the source file */
  filePath: string;
  /** Coverage data for individual lines */
  lines: LineCoverage[];
  /** Total number of lines that can be covered */
  linesFound: number;
  /** Number of lines that were executed at least once */
  linesHit: number;
  /** Total number of branches (optional, may be 0 if not tracked) */
  branchesFound: number;
  /** Number of branches that were taken (optional, may be 0 if not tracked) */
  branchesHit: number;
}

/**
 * Complete coverage report containing data for all source files.
 */
export interface CoverageReport {
  /** Coverage data for each source file */
  files: FileCoverage[];
  /** Summary statistics */
  summary: CoverageSummary;
}

/**
 * Summary statistics for a coverage report.
 */
export interface CoverageSummary {
  /** Total lines found across all files */
  totalLinesFound: number;
  /** Total lines hit across all files */
  totalLinesHit: number;
  /** Total branches found across all files */
  totalBranchesFound: number;
  /** Total branches hit across all files */
  totalBranchesHit: number;
  /** Overall line coverage percentage (0-100) */
  lineCoveragePercent: number;
  /** Overall branch coverage percentage (0-100), or null if no branches */
  branchCoveragePercent: number | null;
}
