import type { CommitInfo, IterationResult, LoopResult } from './types';

/**
 * Possible states of the improvement loop.
 */
export type MachineState =
  | { status: 'running' }
  | { status: 'completed'; result: LoopResult };

/**
 * Context data tracked throughout the loop.
 */
export interface MachineContext {
  commits: CommitInfo[];
  consecutiveFailures: number;
  iteration: number;
  currentCoverage: number;
  startingCoverage: number;
  failureThreshold: number;
}

/**
 * Creates the initial context for the state machine.
 */
export const createInitialContext = (
  startingCoverage: number,
  failureThreshold: number
): MachineContext => ({
  commits: [],
  consecutiveFailures: 0,
  iteration: 0,
  currentCoverage: startingCoverage,
  startingCoverage,
  failureThreshold,
});

/**
 * Increments the iteration counter before processing.
 */
export const incrementIteration = (
  context: MachineContext
): MachineContext => ({
  ...context,
  iteration: context.iteration + 1,
});

/**
 * Processes a threshold_met outcome.
 */
export const handleThresholdMet = (
  context: MachineContext,
  coverage: number
): { state: MachineState; context: MachineContext } => ({
  state: {
    status: 'completed',
    result: {
      success: true,
      finalCoverage: coverage,
      startingCoverage: context.startingCoverage,
      totalIterations: context.iteration,
      commits: context.commits,
      terminationReason: 'threshold_met',
    },
  },
  context,
});

/**
 * Processes a success outcome.
 */
export const handleSuccess = (
  context: MachineContext,
  coverageAfter: number,
  commitHash: string
): { state: MachineState; context: MachineContext } => {
  const newContext: MachineContext = {
    ...context,
    consecutiveFailures: 0,
    currentCoverage: coverageAfter,
    commits: [
      ...context.commits,
      {
        hash: commitHash,
        message: `Iteration ${context.iteration}`,
        coverageAfter,
      },
    ],
  };

  return {
    state: { status: 'running' },
    context: newContext,
  };
};

/**
 * Processes a failure outcome (test_failure, claude_failure, or error).
 */
export const handleFailure = (
  context: MachineContext
): { state: MachineState; context: MachineContext } => {
  const newFailureCount = context.consecutiveFailures + 1;
  const newContext: MachineContext = {
    ...context,
    consecutiveFailures: newFailureCount,
  };

  // Check if failure threshold reached
  if (newFailureCount >= context.failureThreshold) {
    return {
      state: {
        status: 'completed',
        result: {
          success: false,
          finalCoverage: context.currentCoverage,
          startingCoverage: context.startingCoverage,
          totalIterations: context.iteration,
          commits: context.commits,
          terminationReason: 'failure_threshold_reached',
        },
      },
      context: newContext,
    };
  }

  return {
    state: { status: 'running' },
    context: newContext,
  };
};

/**
 * Result type returned by outcome handlers.
 */
type HandlerResult = { state: MachineState; context: MachineContext };

/**
 * Maps iteration outcomes to their handler functions.
 * Each handler receives the context and full result, extracting what it needs.
 */
const outcomeHandlers: Record<
  IterationResult['outcome'],
  (context: MachineContext, result: IterationResult) => HandlerResult
> = {
  threshold_met: (context, result) => {
    const { coverage } = result as Extract<
      IterationResult,
      { outcome: 'threshold_met' }
    >;
    return handleThresholdMet(context, coverage);
  },
  success: (context, result) => {
    const { coverageAfter, commitHash } = result as Extract<
      IterationResult,
      { outcome: 'success' }
    >;
    return handleSuccess(context, coverageAfter, commitHash);
  },
  test_failure: (context) => handleFailure(context),
  claude_failure: (context) => handleFailure(context),
  error: (context) => handleFailure(context),
};

/**
 * Processes an iteration result and returns the new state and context.
 */
export const processIterationResult = (
  context: MachineContext,
  result: IterationResult
): HandlerResult => {
  return outcomeHandlers[result.outcome](context, result);
};
