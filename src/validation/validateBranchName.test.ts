import { describe, expect, it } from 'vitest';
import { validateBranchName } from './validateBranchName';

describe.concurrent('validateBranchName', () => {
  describe('valid branch names', () => {
    const validCases = [
      ['simple branch name', 'coverage-ratchet'],
      ['branch name with slashes', 'feature/coverage-ratchet'],
      ['branch name with numbers', 'coverage-ratchet-123'],
      ['branch name with underscores', 'coverage_ratchet'],
      ['branch name with dots', 'coverage.ratchet'],
      [
        'branch name with leading/trailing whitespace (trimmed)',
        '  coverage-ratchet  ',
      ],
    ] as const;

    it.each(validCases)('should return valid for %s', (_, input) => {
      expect(validateBranchName(input)).toBeValid();
    });
  });

  describe('empty/missing values', () => {
    const emptyCases = [
      ['undefined', undefined],
      ['empty string', ''],
      ['whitespace only', '   '],
    ] as const;

    it.each(emptyCases)('should return error when value is %s', (_, input) => {
      expect(validateBranchName(input)).toBeError(
        'Please enter a branch name.'
      );
    });
  });

  describe('invalid characters', () => {
    const invalidCharCases = [
      ['tilde', 'coverage~ratchet', '~'],
      ['caret', 'coverage^ratchet', '^'],
      ['colon', 'coverage:ratchet', ':'],
      ['question mark', 'coverage?ratchet', '?'],
      ['asterisk', 'coverage*ratchet', '*'],
      ['open bracket', 'coverage[ratchet', '['],
      ['backslash', 'coverage\\ratchet', '\\'],
    ] as const;

    it.each(
      invalidCharCases
    )('should return error for branch name containing %s', (_, input, char) => {
      expect(validateBranchName(input)).toBeError(
        `Branch name contains invalid character: ${char}`
      );
    });
  });

  describe('invalid patterns', () => {
    const invalidPatternCases = [
      [
        'starting with a dot',
        '.coverage-ratchet',
        'Branch name cannot start with a dot.',
      ],
      [
        'ending with a dot',
        'coverage-ratchet.',
        'Branch name cannot end with a dot.',
      ],
      [
        'starting with a hyphen',
        '-coverage-ratchet',
        'Branch name cannot start with a hyphen.',
      ],
      [
        'containing consecutive dots',
        'coverage..ratchet',
        'Branch name cannot contain consecutive dots (..).',
      ],
      [
        'containing spaces',
        'coverage ratchet',
        'Branch name cannot contain spaces.',
      ],
      [
        'ending with .lock',
        'coverage-ratchet.lock',
        'Branch name cannot end with .lock.',
      ],
      [
        'containing @{',
        'coverage@{ratchet',
        'Branch name cannot contain the sequence @{.',
      ],
      ['that is just @', '@', 'Branch name cannot be just @.'],
      [
        'ending with slash',
        'coverage-ratchet/',
        'Branch name cannot end with a slash.',
      ],
      [
        'containing consecutive slashes',
        'feature//coverage-ratchet',
        'Branch name cannot contain consecutive slashes.',
      ],
    ] as const;

    it.each(
      invalidPatternCases
    )('should return error for branch name %s', (_, input, expectedError) => {
      expect(validateBranchName(input)).toBeError(expectedError);
    });
  });
});
