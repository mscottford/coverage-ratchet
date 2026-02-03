import { describe, expect, it } from 'vitest';
import { parseLcovReport } from './parseLcovReport';

describe.concurrent('parseLcovReport', () => {
  it('should parse a simple LCOV report with one file', () => {
    const lcov = `SF:/path/to/file.ts
DA:1,1
DA:2,1
DA:3,0
LF:3
LH:2
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.files).toHaveLength(1);
    expect(result.files[0].filePath).toBe('/path/to/file.ts');
    expect(result.files[0].linesFound).toBe(3);
    expect(result.files[0].linesHit).toBe(2);
    expect(result.files[0].lines).toEqual([
      { lineNumber: 1, executionCount: 1 },
      { lineNumber: 2, executionCount: 1 },
      { lineNumber: 3, executionCount: 0 },
    ]);
  });

  it('should parse LCOV report with multiple files', () => {
    const lcov = `SF:/path/to/file1.ts
DA:1,1
LF:1
LH:1
end_of_record
SF:/path/to/file2.ts
DA:1,0
DA:2,0
LF:2
LH:0
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.files).toHaveLength(2);
    expect(result.files[0].filePath).toBe('/path/to/file1.ts');
    expect(result.files[1].filePath).toBe('/path/to/file2.ts');
  });

  it('should calculate correct summary statistics', () => {
    const lcov = `SF:/path/to/file1.ts
DA:1,1
DA:2,1
LF:2
LH:2
end_of_record
SF:/path/to/file2.ts
DA:1,0
DA:2,0
LF:2
LH:0
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.summary.totalLinesFound).toBe(4);
    expect(result.summary.totalLinesHit).toBe(2);
    expect(result.summary.lineCoveragePercent).toBe(50);
  });

  it('should parse branch coverage data when present', () => {
    const lcov = `SF:/path/to/file.ts
DA:1,1
LF:1
LH:1
BRF:4
BRH:2
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.files[0].branchesFound).toBe(4);
    expect(result.files[0].branchesHit).toBe(2);
    expect(result.summary.totalBranchesFound).toBe(4);
    expect(result.summary.totalBranchesHit).toBe(2);
    expect(result.summary.branchCoveragePercent).toBe(50);
  });

  it('should return null branch coverage percent when no branches', () => {
    const lcov = `SF:/path/to/file.ts
DA:1,1
LF:1
LH:1
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.summary.branchCoveragePercent).toBeNull();
  });

  it('should handle empty LCOV content', () => {
    const lcov = '';

    const result = parseLcovReport(lcov);

    expect(result.files).toHaveLength(0);
    expect(result.summary.totalLinesFound).toBe(0);
    expect(result.summary.totalLinesHit).toBe(0);
    expect(result.summary.lineCoveragePercent).toBe(0);
  });

  it('should handle LCOV content with only whitespace', () => {
    const lcov = '   \n\n   ';

    const result = parseLcovReport(lcov);

    expect(result.files).toHaveLength(0);
  });

  it('should handle high execution counts', () => {
    const lcov = `SF:/path/to/file.ts
DA:1,99999
LF:1
LH:1
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.files[0].lines[0].executionCount).toBe(99999);
  });

  it('should calculate 100% coverage correctly', () => {
    const lcov = `SF:/path/to/file.ts
DA:1,1
DA:2,5
DA:3,1
LF:3
LH:3
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.summary.lineCoveragePercent).toBe(100);
  });

  it('should calculate 0% coverage correctly', () => {
    const lcov = `SF:/path/to/file.ts
DA:1,0
DA:2,0
LF:2
LH:0
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.summary.lineCoveragePercent).toBe(0);
  });

  it('should handle Windows-style line endings', () => {
    const lcov =
      'SF:/path/to/file.ts\r\nDA:1,1\r\nLF:1\r\nLH:1\r\nend_of_record\r\n';

    const result = parseLcovReport(lcov);

    expect(result.files).toHaveLength(1);
    expect(result.files[0].filePath).toBe('/path/to/file.ts');
  });

  it('should ignore unknown LCOV markers', () => {
    const lcov = `SF:/path/to/file.ts
FN:1,functionName
FNDA:5,functionName
FNF:1
FNH:1
DA:1,1
LF:1
LH:1
end_of_record`;

    const result = parseLcovReport(lcov);

    expect(result.files).toHaveLength(1);
    expect(result.files[0].linesFound).toBe(1);
  });
});
