import { describe, expect, it } from 'vitest';
import { validateCoverageThreshold } from './validateCoverageThreshold';

describe.concurrent('validateCoverageThreshold', () => {
  it('should return error for percentage 0', () => {
    expect(validateCoverageThreshold('0')).toBeError(
      'Coverage threshold must be between 1 and 100.'
    );
  });

  it('should return valid for valid percentage 1', () => {
    expect(validateCoverageThreshold('1')).toBeValid();
  });

  it('should return valid for valid percentage 100', () => {
    expect(validateCoverageThreshold('100')).toBeValid();
  });

  it('should return valid for valid percentage 50', () => {
    expect(validateCoverageThreshold('50')).toBeValid();
  });

  it('should return valid for valid decimal percentage', () => {
    expect(validateCoverageThreshold('75.5')).toBeValid();
  });

  it('should return valid for valid decimal percentage with many decimals', () => {
    expect(validateCoverageThreshold('33.333')).toBeValid();
  });

  it('should return error for value less than 0', () => {
    expect(validateCoverageThreshold('-1')).toBeError(
      'Coverage threshold must be between 1 and 100.'
    );
  });

  it('should return error for value greater than 100', () => {
    expect(validateCoverageThreshold('101')).toBeError(
      'Coverage threshold must be between 1 and 100.'
    );
  });

  it('should return error for non-numeric input', () => {
    expect(validateCoverageThreshold('abc')).toBeError(
      'Please enter a valid number.'
    );
  });

  it('should return error for empty string', () => {
    expect(validateCoverageThreshold('')).toBeError('Please enter a value.');
  });

  it('should return error for undefined', () => {
    expect(validateCoverageThreshold(undefined)).toBeError(
      'Please enter a value.'
    );
  });

  it('should return error for whitespace only', () => {
    expect(validateCoverageThreshold('   ')).toBeError('Please enter a value.');
  });

  it('should handle string with leading/trailing whitespace', () => {
    expect(validateCoverageThreshold('  50  ')).toBeValid();
  });

  it('should accept trailing % symbol', () => {
    expect(validateCoverageThreshold('50%')).toBeValid();
  });

  it('should accept trailing % symbol with decimals', () => {
    expect(validateCoverageThreshold('75.5%')).toBeValid();
  });

  it('should return error for multiple numbers', () => {
    expect(validateCoverageThreshold('50 60')).toBeError(
      'Please enter a valid number.'
    );
  });

  it('should return error for negative decimal', () => {
    expect(validateCoverageThreshold('-0.5')).toBeError(
      'Coverage threshold must be between 1 and 100.'
    );
  });

  it('should return error for value slightly over 100', () => {
    expect(validateCoverageThreshold('100.1')).toBeError(
      'Coverage threshold must be between 1 and 100.'
    );
  });
});
