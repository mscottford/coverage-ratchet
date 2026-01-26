import { describe, expect, it } from 'vitest';
import { validateCoverageThreshold } from './validateCoverageThreshold.js';

describe('validateCoverageThreshold', () => {
  it('should return undefined for valid percentage 0', () => {
    expect(validateCoverageThreshold('0')).toBe(undefined);
  });

  it('should return undefined for valid percentage 100', () => {
    expect(validateCoverageThreshold('100')).toBe(undefined);
  });

  it('should return undefined for valid percentage 50', () => {
    expect(validateCoverageThreshold('50')).toBe(undefined);
  });

  it('should return undefined for valid decimal percentage', () => {
    expect(validateCoverageThreshold('75.5')).toBe(undefined);
  });

  it('should return undefined for valid decimal percentage with many decimals', () => {
    expect(validateCoverageThreshold('33.333')).toBe(undefined);
  });

  it('should return error for value less than 0', () => {
    expect(validateCoverageThreshold('-1')).toBe(
      'Coverage threshold must be between 0 and 100.'
    );
  });

  it('should return error for value greater than 100', () => {
    expect(validateCoverageThreshold('101')).toBe(
      'Coverage threshold must be between 0 and 100.'
    );
  });

  it('should return error for non-numeric input', () => {
    expect(validateCoverageThreshold('abc')).toBe(
      'Please enter a valid number.'
    );
  });

  it('should return error for empty string', () => {
    expect(validateCoverageThreshold('')).toBe('Please enter a value.');
  });

  it('should return error for undefined', () => {
    expect(validateCoverageThreshold(undefined)).toBe('Please enter a value.');
  });

  it('should return error for whitespace only', () => {
    expect(validateCoverageThreshold('   ')).toBe('Please enter a value.');
  });

  it('should handle string with leading/trailing whitespace', () => {
    expect(validateCoverageThreshold('  50  ')).toBe(undefined);
  });

  it('should accept trailing % symbol', () => {
    expect(validateCoverageThreshold('50%')).toBe(undefined);
  });

  it('should accept trailing % symbol with decimals', () => {
    expect(validateCoverageThreshold('75.5%')).toBe(undefined);
  });

  it('should return error for multiple numbers', () => {
    expect(validateCoverageThreshold('50 60')).toBe(
      'Please enter a valid number.'
    );
  });

  it('should return error for negative decimal', () => {
    expect(validateCoverageThreshold('-0.5')).toBe(
      'Coverage threshold must be between 0 and 100.'
    );
  });

  it('should return error for value slightly over 100', () => {
    expect(validateCoverageThreshold('100.1')).toBe(
      'Coverage threshold must be between 0 and 100.'
    );
  });
});
