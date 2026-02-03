import { describe, expect, it } from 'vitest';
import {
  ClaudeInvocationError,
  CoverageParseError,
  CoverageRatchetError,
  GitOperationError,
  PreflightError,
  PullRequestError,
  SetupError,
} from './index';

describe('CoverageRatchetError', () => {
  it('should have correct name', () => {
    const error = new CoverageRatchetError('test message');
    expect(error.name).toBe('CoverageRatchetError');
  });

  it('should have correct message', () => {
    const error = new CoverageRatchetError('test message');
    expect(error.message).toBe('test message');
  });

  it('should be an instance of Error', () => {
    const error = new CoverageRatchetError('test');
    expect(error).toBeInstanceOf(Error);
  });
});

describe('Error subclasses', () => {
  const errorClasses = [
    { ErrorClass: PreflightError, name: 'PreflightError' },
    { ErrorClass: SetupError, name: 'SetupError' },
    { ErrorClass: CoverageParseError, name: 'CoverageParseError' },
    { ErrorClass: ClaudeInvocationError, name: 'ClaudeInvocationError' },
    { ErrorClass: GitOperationError, name: 'GitOperationError' },
    { ErrorClass: PullRequestError, name: 'PullRequestError' },
  ];

  it.each(errorClasses)('$name should have correct name property', ({
    ErrorClass,
    name,
  }) => {
    const error = new ErrorClass('test message');
    expect(error.name).toBe(name);
  });

  it.each(
    errorClasses
  )('$name should be an instance of CoverageRatchetError', ({ ErrorClass }) => {
    const error = new ErrorClass('test message');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });

  it.each(errorClasses)('$name should be an instance of Error', ({
    ErrorClass,
  }) => {
    const error = new ErrorClass('test message');
    expect(error).toBeInstanceOf(Error);
  });

  it.each(errorClasses)('$name should preserve the error message', ({
    ErrorClass,
  }) => {
    const error = new ErrorClass('custom error message');
    expect(error.message).toBe('custom error message');
  });
});
