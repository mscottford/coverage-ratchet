/**
 * Base error class for coverage-ratchet errors.
 * All custom errors extend this class.
 */
export class CoverageRatchetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CoverageRatchetError';
  }
}

/**
 * Error thrown during preflight checks.
 * Indicates the environment is not properly configured.
 */
export class PreflightError extends CoverageRatchetError {
  constructor(message: string) {
    super(message);
    this.name = 'PreflightError';
  }
}

/**
 * Error thrown during environment setup.
 * Indicates failure to set up git worktree or branch.
 */
export class SetupError extends CoverageRatchetError {
  constructor(message: string) {
    super(message);
    this.name = 'SetupError';
  }
}

/**
 * Error thrown when parsing coverage reports.
 * Indicates the coverage file is missing, invalid, or unparseable.
 */
export class CoverageParseError extends CoverageRatchetError {
  constructor(message: string) {
    super(message);
    this.name = 'CoverageParseError';
  }
}

/**
 * Error thrown when invoking Claude CLI.
 * Indicates failure to communicate with or get response from Claude.
 */
export class ClaudeInvocationError extends CoverageRatchetError {
  constructor(message: string) {
    super(message);
    this.name = 'ClaudeInvocationError';
  }
}

/**
 * Error thrown during git operations.
 * Indicates failure in git commands like commit, push, or clean.
 */
export class GitOperationError extends CoverageRatchetError {
  constructor(message: string) {
    super(message);
    this.name = 'GitOperationError';
  }
}

/**
 * Error thrown during pull request creation.
 * Indicates failure to create PR via GitHub CLI.
 */
export class PullRequestError extends CoverageRatchetError {
  constructor(message: string) {
    super(message);
    this.name = 'PullRequestError';
  }
}
