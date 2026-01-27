import { describe, expect, it } from 'vitest';
import { validateBranchName } from './validateBranchName.js';

describe.concurrent('validateBranchName', () => {
  it('should return error when value is undefined', () => {
    expect(validateBranchName(undefined)).toBeError(
      'Please enter a branch name.'
    );
  });

  it('should return error when value is empty string', () => {
    expect(validateBranchName('')).toBeError('Please enter a branch name.');
  });

  it('should return error when value is whitespace only', () => {
    expect(validateBranchName('   ')).toBeError('Please enter a branch name.');
  });

  it('should return valid for simple branch name', () => {
    expect(validateBranchName('coverage-ratchet')).toBeValid();
  });

  it('should return valid for branch name with slashes', () => {
    expect(validateBranchName('feature/coverage-ratchet')).toBeValid();
  });

  it('should return valid for branch name with numbers', () => {
    expect(validateBranchName('coverage-ratchet-123')).toBeValid();
  });

  it('should return valid for branch name with underscores', () => {
    expect(validateBranchName('coverage_ratchet')).toBeValid();
  });

  it('should return valid for branch name with dots', () => {
    expect(validateBranchName('coverage.ratchet')).toBeValid();
  });

  it('should return error for branch name starting with a dot', () => {
    expect(validateBranchName('.coverage-ratchet')).toBeError(
      'Branch name cannot start with a dot.'
    );
  });

  it('should return error for branch name ending with a dot', () => {
    expect(validateBranchName('coverage-ratchet.')).toBeError(
      'Branch name cannot end with a dot.'
    );
  });

  it('should return error for branch name starting with a hyphen', () => {
    expect(validateBranchName('-coverage-ratchet')).toBeError(
      'Branch name cannot start with a hyphen.'
    );
  });

  it('should return error for branch name containing consecutive dots', () => {
    expect(validateBranchName('coverage..ratchet')).toBeError(
      'Branch name cannot contain consecutive dots (..).'
    );
  });

  it('should return error for branch name containing spaces', () => {
    expect(validateBranchName('coverage ratchet')).toBeError(
      'Branch name cannot contain spaces.'
    );
  });

  it('should return error for branch name containing tilde', () => {
    expect(validateBranchName('coverage~ratchet')).toBeError(
      'Branch name contains invalid character: ~'
    );
  });

  it('should return error for branch name containing caret', () => {
    expect(validateBranchName('coverage^ratchet')).toBeError(
      'Branch name contains invalid character: ^'
    );
  });

  it('should return error for branch name containing colon', () => {
    expect(validateBranchName('coverage:ratchet')).toBeError(
      'Branch name contains invalid character: :'
    );
  });

  it('should return error for branch name containing question mark', () => {
    expect(validateBranchName('coverage?ratchet')).toBeError(
      'Branch name contains invalid character: ?'
    );
  });

  it('should return error for branch name containing asterisk', () => {
    expect(validateBranchName('coverage*ratchet')).toBeError(
      'Branch name contains invalid character: *'
    );
  });

  it('should return error for branch name containing open bracket', () => {
    expect(validateBranchName('coverage[ratchet')).toBeError(
      'Branch name contains invalid character: ['
    );
  });

  it('should return error for branch name containing backslash', () => {
    expect(validateBranchName('coverage\\ratchet')).toBeError(
      'Branch name contains invalid character: \\'
    );
  });

  it('should return error for branch name ending with .lock', () => {
    expect(validateBranchName('coverage-ratchet.lock')).toBeError(
      'Branch name cannot end with .lock.'
    );
  });

  it('should return error for branch name containing @{', () => {
    expect(validateBranchName('coverage@{ratchet')).toBeError(
      'Branch name cannot contain the sequence @{.'
    );
  });

  it('should return error for branch name that is just @', () => {
    expect(validateBranchName('@')).toBeError('Branch name cannot be just @.');
  });

  it('should return error for branch name ending with slash', () => {
    expect(validateBranchName('coverage-ratchet/')).toBeError(
      'Branch name cannot end with a slash.'
    );
  });

  it('should return error for branch name containing consecutive slashes', () => {
    expect(validateBranchName('feature//coverage-ratchet')).toBeError(
      'Branch name cannot contain consecutive slashes.'
    );
  });

  it('should handle trimming whitespace', () => {
    expect(validateBranchName('  coverage-ratchet  ')).toBeValid();
  });
});
