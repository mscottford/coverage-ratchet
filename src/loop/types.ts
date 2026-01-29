/**
 * State tracked across loop iterations.
 */
export interface LoopState {
  /** Current iteration number (1-based) */
  iteration: number;
  /** Number of consecutive failures */
  consecutiveFailures: number;
  /** History of coverage percentages */
  coverageHistory: number[];
  /** List of commits made during the loop */
  commits: CommitInfo[];
  /** Whether the coverage threshold has been met */
  thresholdMet: boolean;
}

/**
 * Information about a commit made during the loop.
 */
export interface CommitInfo {
  /** Git commit hash */
  hash: string;
  /** Commit message */
  message: string;
  /** Coverage percentage after this commit */
  coverageAfter: number;
}

/**
 * Result of a single iteration.
 */
export type IterationResult =
  | { outcome: 'success'; coverageAfter: number; commitHash: string }
  | { outcome: 'threshold_met'; coverage: number }
  | { outcome: 'test_failure'; errorMessage: string }
  | { outcome: 'claude_failure'; errorMessage: string }
  | { outcome: 'error'; errorMessage: string };

/**
 * Final result of the improvement loop.
 */
export interface LoopResult {
  /** Whether the loop completed successfully (threshold met or improvement made) */
  success: boolean;
  /** Final coverage percentage */
  finalCoverage: number;
  /** Starting coverage percentage */
  startingCoverage: number;
  /** Total iterations run */
  totalIterations: number;
  /** List of commits made */
  commits: CommitInfo[];
  /** Reason for loop termination */
  terminationReason:
    | 'threshold_met'
    | 'failure_threshold_reached'
    | 'no_improvement'
    | 'error';
  /** Error message if terminated due to error */
  errorMessage?: string;
}

import type { Logger, TaskLogFactory } from '~/types/index.js';

/**
 * Options for running the improvement loop.
 */
export interface LoopOptions {
  /** Path to the working directory */
  workingDirectory: string;
  /** Path to the test script */
  testScriptPath: string;
  /** Path to the coverage report file */
  coverageReportPath: string;
  /** Target coverage percentage */
  coverageThreshold: number;
  /** Maximum consecutive failures before stopping */
  failureThreshold: number;
  /** Glob pattern for test files */
  testFilePattern: string;
  /** Timeout for test script execution in minutes */
  testTimeoutMinutes: number;
  /** Timeout for Claude process execution in minutes */
  claudeTimeoutMinutes: number;
  /** Name to use as the commit author */
  commitAuthorName: string;
  /** Email to use as the commit author */
  commitAuthorEmail: string;
  /** Optional testing guidelines content */
  testingGuidelines?: string;
  /** Optional bootstrap script path */
  bootstrapScriptPath?: string;
  /** Optional list of Claude tools to allow (replaces defaults) */
  allowedTools?: string[];
  /** Optional list of additional Claude tools to allow (appends to defaults) */
  additionalAllowedTools?: string[];
  /** Factory for creating TaskLog instances (used for Claude streaming output) */
  createTaskLog?: TaskLogFactory;
  /** Logger for plain progress messages */
  logger?: Logger;
}

/**
 * Options for running a single iteration.
 */
export interface IterationOptions {
  /** The loop options */
  loopOptions: LoopOptions;
  /** Coverage percentage before this iteration */
  previousCoverage: number;
  /** Current iteration number */
  iterationNumber: number;
  /** Logger for progress messages */
  logger?: Logger;
  /** Factory for creating TaskLog instances (used for Claude streaming output) */
  createTaskLog?: TaskLogFactory;
}
