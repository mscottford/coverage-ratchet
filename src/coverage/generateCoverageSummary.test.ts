import { describe, expect, it } from 'vitest';
import { generateCoverageSummary } from './generateCoverageSummary.js';
import type { CoverageReport, FileCoverage } from './types.js';

describe.concurrent('generateCoverageSummary', () => {
  const createFile = (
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

  const createReport = (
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

  it('should include overall coverage percentage', () => {
    const report = createReport(
      [createFile('/src/utils.ts', 100, 75)],
      75
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toContain('75%');
  });

  it('should include target threshold', () => {
    const report = createReport([], 50);

    const result = generateCoverageSummary(report, 80);

    expect(result).toContain('80%');
  });

  it('should include gap when below threshold', () => {
    const report = createReport([], 70);

    const result = generateCoverageSummary(report, 80);

    expect(result).toContain('10');
    expect(result.toLowerCase()).toContain('gap');
  });

  it('should indicate when threshold is met', () => {
    const report = createReport([], 85);

    const result = generateCoverageSummary(report, 80);

    expect(result.toLowerCase()).toContain('met');
  });

  it('should list files with lowest coverage', () => {
    const report = createReport(
      [
        createFile('/src/low.ts', 5, 1, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
          { lineNumber: 3, executionCount: 0 },
          { lineNumber: 4, executionCount: 0 },
          { lineNumber: 5, executionCount: 0 },
        ]),
        createFile('/src/medium.ts', 2, 1, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
        ]),
        createFile('/src/high.ts', 10, 9, [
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

    expect(result).toContain('/src/low.ts');
    expect(result).toContain('20%');
  });

  it('should include uncovered lines for files with gaps', () => {
    const report = createReport(
      [
        createFile('/src/utils.ts', 4, 2, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
          { lineNumber: 3, executionCount: 1 },
          { lineNumber: 4, executionCount: 0 },
        ]),
      ],
      50
    );

    const result = generateCoverageSummary(report, 80);

    expect(result).toContain('2');
    expect(result).toContain('4');
  });

  it('should limit number of files shown', () => {
    const files = Array.from({ length: 20 }, (_, i) =>
      createFile(`/src/file${i}.ts`, 100, i * 5)
    );
    const report = createReport(files, 50);

    const result = generateCoverageSummary(report, 80);

    // Should not list all 20 files
    const fileMatches = result.match(/\/src\/file\d+\.ts/g) || [];
    expect(fileMatches.length).toBeLessThanOrEqual(10);
  });

  it('should handle empty report', () => {
    const report = createReport([], 0);

    const result = generateCoverageSummary(report, 80);

    expect(result).toContain('0%');
  });

  it('should sort files by coverage percentage ascending', () => {
    const report = createReport(
      [
        createFile('/src/high.ts', 10, 9, [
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
        createFile('/src/low.ts', 10, 1, [
          { lineNumber: 1, executionCount: 1 },
          { lineNumber: 2, executionCount: 0 },
          { lineNumber: 3, executionCount: 0 },
          { lineNumber: 4, executionCount: 0 },
          { lineNumber: 5, executionCount: 0 },
          { lineNumber: 6, executionCount: 0 },
          { lineNumber: 7, executionCount: 0 },
          { lineNumber: 8, executionCount: 0 },
          { lineNumber: 9, executionCount: 0 },
          { lineNumber: 10, executionCount: 0 },
        ]),
        createFile('/src/medium.ts', 10, 5, [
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
      50
    );

    const result = generateCoverageSummary(report, 80);

    const lowIndex = result.indexOf('/src/low.ts');
    const mediumIndex = result.indexOf('/src/medium.ts');
    const highIndex = result.indexOf('/src/high.ts');

    // Low coverage files should appear first
    expect(lowIndex).toBeLessThan(mediumIndex);
    expect(mediumIndex).toBeLessThan(highIndex);
  });
});
