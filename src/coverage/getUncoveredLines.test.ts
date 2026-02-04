import { describe, expect, it } from 'vitest';
import { getUncoveredLines } from './getUncoveredLines';
import type { CoverageReport, FileCoverage } from './types';

describe.concurrent('getUncoveredLines', () => {
  const createFakeFile = (
    filePath: string,
    lines: Array<{ lineNumber: number; executionCount: number }>
  ): FileCoverage => ({
    filePath,
    lines,
    linesFound: lines.length,
    linesHit: lines.filter((l) => l.executionCount > 0).length,
    branchesFound: 0,
    branchesHit: 0,
  });

  const createFakeReport = (files: FileCoverage[]): CoverageReport => ({
    files,
    summary: {
      totalLinesFound: files.reduce((sum, f) => sum + f.linesFound, 0),
      totalLinesHit: files.reduce((sum, f) => sum + f.linesHit, 0),
      totalBranchesFound: 0,
      totalBranchesHit: 0,
      lineCoveragePercent: 0,
      branchCoveragePercent: null,
    },
  });

  it('should return uncovered lines for a single file', () => {
    const report = createFakeReport([
      createFakeFile('/src/utils.ts', [
        { lineNumber: 1, executionCount: 1 },
        { lineNumber: 2, executionCount: 0 },
        { lineNumber: 3, executionCount: 1 },
        { lineNumber: 4, executionCount: 0 },
      ]),
    ]);

    const result = getUncoveredLines(report);

    expect(result).toHaveLength(1);
    expect(result[0].filePath).toBe('/src/utils.ts');
    expect(result[0].uncoveredLines).toEqual([2, 4]);
  });

  it('should return uncovered lines for multiple files', () => {
    const report = createFakeReport([
      createFakeFile('/src/a.ts', [
        { lineNumber: 1, executionCount: 0 },
        { lineNumber: 2, executionCount: 1 },
      ]),
      createFakeFile('/src/b.ts', [
        { lineNumber: 1, executionCount: 0 },
        { lineNumber: 2, executionCount: 0 },
      ]),
    ]);

    const result = getUncoveredLines(report);

    expect(result).toHaveLength(2);
    expect(result[0].filePath).toBe('/src/a.ts');
    expect(result[0].uncoveredLines).toEqual([1]);
    expect(result[1].filePath).toBe('/src/b.ts');
    expect(result[1].uncoveredLines).toEqual([1, 2]);
  });

  it('should not include files with full coverage', () => {
    const report = createFakeReport([
      createFakeFile('/src/covered.ts', [
        { lineNumber: 1, executionCount: 1 },
        { lineNumber: 2, executionCount: 5 },
      ]),
      createFakeFile('/src/partial.ts', [
        { lineNumber: 1, executionCount: 1 },
        { lineNumber: 2, executionCount: 0 },
      ]),
    ]);

    const result = getUncoveredLines(report);

    expect(result).toHaveLength(1);
    expect(result[0].filePath).toBe('/src/partial.ts');
  });

  it('should return empty array when all files are fully covered', () => {
    const report = createFakeReport([
      createFakeFile('/src/a.ts', [{ lineNumber: 1, executionCount: 1 }]),
      createFakeFile('/src/b.ts', [{ lineNumber: 1, executionCount: 2 }]),
    ]);

    const result = getUncoveredLines(report);

    expect(result).toHaveLength(0);
  });

  it('should return empty array for empty report', () => {
    const report = createFakeReport([]);

    const result = getUncoveredLines(report);

    expect(result).toHaveLength(0);
  });

  it('should include coverage percentage for each file', () => {
    const report = createFakeReport([
      createFakeFile('/src/utils.ts', [
        { lineNumber: 1, executionCount: 1 },
        { lineNumber: 2, executionCount: 0 },
        { lineNumber: 3, executionCount: 1 },
        { lineNumber: 4, executionCount: 0 },
      ]),
    ]);

    const result = getUncoveredLines(report);

    expect(result[0].coveragePercent).toBe(50);
  });

  it('should handle file with zero coverage', () => {
    const report = createFakeReport([
      createFakeFile('/src/untested.ts', [
        { lineNumber: 1, executionCount: 0 },
        { lineNumber: 2, executionCount: 0 },
        { lineNumber: 3, executionCount: 0 },
      ]),
    ]);

    const result = getUncoveredLines(report);

    expect(result).toHaveLength(1);
    expect(result[0].coveragePercent).toBe(0);
    expect(result[0].uncoveredLines).toEqual([1, 2, 3]);
  });

  it('should sort lines in ascending order', () => {
    const report = createFakeReport([
      createFakeFile('/src/utils.ts', [
        { lineNumber: 10, executionCount: 0 },
        { lineNumber: 5, executionCount: 0 },
        { lineNumber: 15, executionCount: 0 },
        { lineNumber: 1, executionCount: 0 },
      ]),
    ]);

    const result = getUncoveredLines(report);

    expect(result[0].uncoveredLines).toEqual([1, 5, 10, 15]);
  });
});
