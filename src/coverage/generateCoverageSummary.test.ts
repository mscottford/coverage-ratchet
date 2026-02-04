import { describe, expect, it } from 'vitest';
import { generateCoverageSummary } from './generateCoverageSummary';
import type { CoverageReport, FileCoverage } from './types';

describe('generateCoverageSummary', () => {
  const createFakeFile = (
    filePath: string,
    linesFound: number,
    linesHit: number,
    lines: Array<{ lineNumber: number; executionCount: number }> = []
  ): FileCoverage => ({
    filePath,
    lines,
    linesFound,
    linesHit,
    branchesFound: 0,
    branchesHit: 0,
  });

  const createFakeReport = (
    files: FileCoverage[],
    lineCoveragePercent: number
  ): CoverageReport => ({
    files,
    summary: {
      totalLinesFound: files.reduce((sum, f) => sum + f.linesFound, 0),
      totalLinesHit: files.reduce((sum, f) => sum + f.linesHit, 0),
      totalBranchesFound: 0,
      totalBranchesHit: 0,
      lineCoveragePercent,
      branchCoveragePercent: null,
    },
  });

  it('should generate summary for single file below threshold', () => {
    const report = createFakeReport(
      [createFakeFile('/src/utils.ts', 100, 75)],
      75
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should generate summary when threshold is met', () => {
    const report = createFakeReport([], 85);

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should list files sorted by coverage percentage ascending', () => {
    const report = createFakeReport(
      [
        createFakeFile('/src/low.ts', 5, 1, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
          { lineNumber: 3, executionCount: 0 },
          { lineNumber: 4, executionCount: 0 },
          { lineNumber: 5, executionCount: 0 },
        ]),
        createFakeFile('/src/medium.ts', 2, 1, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
        ]),
        createFakeFile('/src/high.ts', 10, 9, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 1 },
          { lineNumber: 3, executionCount: 1 },
          { lineNumber: 4, executionCount: 1 },
          { lineNumber: 5, executionCount: 1 },
          { lineNumber: 6, executionCount: 1 },
          { lineNumber: 7, executionCount: 1 },
          { lineNumber: 8, executionCount: 1 },
          { lineNumber: 9, executionCount: 1 },
          { lineNumber: 10, executionCount: 0 },
        ]),
      ],
      53
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should include uncovered lines for files with gaps', () => {
    const report = createFakeReport(
      [
        createFakeFile('/src/utils.ts', 4, 2, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
          { lineNumber: 3, executionCount: 1 },
          { lineNumber: 4, executionCount: 0 },
        ]),
      ],
      50
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should limit number of files shown to 10', () => {
    const files = Array.from({ length: 20 }, (_, i) =>
      createFakeFile(`/src/file${i}.ts`, 100, i * 5)
    );
    const report = createFakeReport(files, 50);

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should handle empty report', () => {
    const report = createFakeReport([], 0);

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should treat files with 0 lines found as 100% coverage', () => {
    const report = createFakeReport(
      [
        // A file with no executable lines (e.g., just type definitions)
        createFakeFile('/src/types.ts', 0, 0, []),
        // A file with actual coverage gaps
        createFakeFile('/src/utils.ts', 10, 5, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 1 },
          { lineNumber: 3, executionCount: 1 },
          { lineNumber: 4, executionCount: 1 },
          { lineNumber: 5, executionCount: 1 },
          { lineNumber: 6, executionCount: 0 },
          { lineNumber: 7, executionCount: 0 },
          { lineNumber: 8, executionCount: 0 },
          { lineNumber: 9, executionCount: 0 },
          { lineNumber: 10, executionCount: 0 },
        ]),
      ],
      80
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should truncate uncovered lines list when more than 20 lines', () => {
    // Create a file with 30 uncovered lines
    const lines = Array.from({ length: 30 }, (_, i) => ({
      lineNumber: i + 1,
      executionCount: 0,
    }));

    const report = createFakeReport(
      [createFakeFile('/src/largeFile.ts', 30, 0, lines)],
      80
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should show message when more than 10 files have coverage gaps', () => {
    const files = Array.from({ length: 15 }, (_, i) =>
      createFakeFile(`/src/file${i}.ts`, 10, 5, [
        { lineNumber: 1, executionCount: 1 },
        { lineNumber: 2, executionCount: 1 },
        { lineNumber: 3, executionCount: 1 },
        { lineNumber: 4, executionCount: 1 },
        { lineNumber: 5, executionCount: 1 },
        { lineNumber: 6, executionCount: 0 },
        { lineNumber: 7, executionCount: 0 },
        { lineNumber: 8, executionCount: 0 },
        { lineNumber: 9, executionCount: 0 },
        { lineNumber: 10, executionCount: 0 },
      ])
    );

    const report = createFakeReport(files, 50);

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });

  it('should not show more files message when exactly 10 files', () => {
    const files = Array.from({ length: 10 }, (_, i) =>
      createFakeFile(`/src/file${i}.ts`, 10, 5, [
        { lineNumber: 1, executionCount: 1 },
        { lineNumber: 2, executionCount: 0 },
      ])
    );

    const report = createFakeReport(files, 50);

    const result = generateCoverageSummary(report, 80);

    expect(result).toMatchSnapshot();
  });
});
