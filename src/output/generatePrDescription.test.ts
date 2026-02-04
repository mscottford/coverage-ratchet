import { describe, expect, it } from 'vitest';
import { generatePrDescription } from './generatePrDescription';

describe('generatePrDescription', () => {
  it('should generate description for multiple commits', () => {
    const description = generatePrDescription({
      startingCoverage: 50,
      finalCoverage: 75,
      commits: [
        { hash: 'abc1234567890', message: 'Iteration 1', coverageAfter: 60 },
        { hash: 'def4567890123', message: 'Iteration 2', coverageAfter: 75 },
      ],
    });

    expect(description).toMatchSnapshot();
  });

  it('should generate description for single commit', () => {
    const description = generatePrDescription({
      startingCoverage: 50,
      finalCoverage: 65,
      commits: [
        { hash: 'abc1234567890', message: 'Iteration 1', coverageAfter: 65 },
      ],
    });

    expect(description).toMatchSnapshot();
  });

  it('should handle large coverage improvements', () => {
    const description = generatePrDescription({
      startingCoverage: 10,
      finalCoverage: 90,
      commits: [
        { hash: 'commit1hash00', message: 'Iteration 1', coverageAfter: 30 },
        { hash: 'commit2hash00', message: 'Iteration 2', coverageAfter: 55 },
        { hash: 'commit3hash00', message: 'Iteration 3', coverageAfter: 75 },
        { hash: 'commit4hash00', message: 'Iteration 4', coverageAfter: 90 },
      ],
    });

    expect(description).toMatchSnapshot();
  });

  it('should handle zero improvement within iteration', () => {
    const description = generatePrDescription({
      startingCoverage: 50,
      finalCoverage: 60,
      commits: [
        { hash: 'abc1234567890', message: 'Iteration 1', coverageAfter: 60 },
        { hash: 'def4567890123', message: 'Iteration 2', coverageAfter: 60 },
      ],
    });

    expect(description).toMatchSnapshot();
  });
});
