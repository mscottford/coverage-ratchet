import { describe, expect, it } from 'vitest';
import {
  ClaudeInvocationError,
  CoverageParseError,
  CoverageRatchetError,
  GitOperationError,
  PreflightError,
  PullRequestError,
  SetupError,
} from './index.js';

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

describe('PreflightError', () => {
  it('should have correct name', () => {
    const error = new PreflightError('Claude CLI not found');
    expect(error.name).toBe('PreflightError');
  });

  it('should be an instance of CoverageRatchetError', () => {
    const error = new PreflightError('test');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });
});

describe('SetupError', () => {
  it('should have correct name', () => {
    const error = new SetupError('Failed to create worktree');
    expect(error.name).toBe('SetupError');
  });

  it('should be an instance of CoverageRatchetError', () => {
    const error = new SetupError('test');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });
});

describe('CoverageParseError', () => {
  it('should have correct name', () => {
    const error = new CoverageParseError('Invalid LCOV format');
    expect(error.name).toBe('CoverageParseError');
  });

  it('should be an instance of CoverageRatchetError', () => {
    const error = new CoverageParseError('test');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });
});

describe('ClaudeInvocationError', () => {
  it('should have correct name', () => {
    const error = new ClaudeInvocationError('Claude returned error');
    expect(error.name).toBe('ClaudeInvocationError');
  });

  it('should be an instance of CoverageRatchetError', () => {
    const error = new ClaudeInvocationError('test');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });
});

describe('GitOperationError', () => {
  it('should have correct name', () => {
    const error = new GitOperationError('Failed to commit');
    expect(error.name).toBe('GitOperationError');
  });

  it('should be an instance of CoverageRatchetError', () => {
    const error = new GitOperationError('test');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });
});

describe('PullRequestError', () => {
  it('should have correct name', () => {
    const error = new PullRequestError('Failed to create PR');
    expect(error.name).toBe('PullRequestError');
  });

  it('should be an instance of CoverageRatchetError', () => {
    const error = new PullRequestError('test');
    expect(error).toBeInstanceOf(CoverageRatchetError);
  });
});
