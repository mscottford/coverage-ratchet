import { describe, expect, it } from 'vitest';
import { validateFailureThreshold } from './validateFailureThreshold.js';

describe.concurrent('validateFailureThreshold', () => {
  it('should return error when value is undefined', () => {
    expect(validateFailureThreshold(undefined)).toBeError(
      'Please enter a value.'
    );
  });

  it('should return error when value is empty string', () => {
    expect(validateFailureThreshold('')).toBeError('Please enter a value.');
  });

  it('should return error when value is whitespace only', () => {
    expect(validateFailureThreshold('   ')).toBeError('Please enter a value.');
  });

  it('should return valid for positive integer 1', () => {
    expect(validateFailureThreshold('1')).toBeValid();
  });

  it('should return valid for positive integer 5', () => {
    expect(validateFailureThreshold('5')).toBeValid();
  });

  it('should return valid for positive integer 10', () => {
    expect(validateFailureThreshold('10')).toBeValid();
  });

  it('should return valid for large positive integer', () => {
    expect(validateFailureThreshold('100')).toBeValid();
  });

  it('should return error for zero', () => {
    expect(validateFailureThreshold('0')).toBeError(
      'Failure threshold must be a positive integer.'
    );
  });

  it('should return error for negative integer', () => {
    expect(validateFailureThreshold('-1')).toBeError(
      'Failure threshold must be a positive integer.'
    );
  });

  it('should return error for negative integer with larger value', () => {
    expect(validateFailureThreshold('-10')).toBeError(
      'Failure threshold must be a positive integer.'
    );
  });

  it('should return error for decimal value', () => {
    expect(validateFailureThreshold('5.5')).toBeError(
      'Failure threshold must be a whole number.'
    );
  });

  it('should return error for decimal value with .0', () => {
    expect(validateFailureThreshold('5.0')).toBeError(
      'Failure threshold must be a whole number.'
    );
  });

  it('should return error for non-numeric input', () => {
    expect(validateFailureThreshold('abc')).toBeError(
      'Please enter a valid number.'
    );
  });

  it('should return error for mixed alphanumeric input', () => {
    expect(validateFailureThreshold('5abc')).toBeError(
      'Please enter a valid number.'
    );
  });

  it('should handle leading/trailing whitespace', () => {
    expect(validateFailureThreshold('  5  ')).toBeValid();
  });

  it('should return error for Infinity', () => {
    expect(validateFailureThreshold('Infinity')).toBeError(
      'Please enter a valid number.'
    );
  });

  it('should return error for NaN string', () => {
    expect(validateFailureThreshold('NaN')).toBeError(
      'Please enter a valid number.'
    );
  });
});
