import { describe, expect, it } from 'vitest';
import {
  createInitialContext,
  handleFailure,
  handleSuccess,
  handleThresholdMet,
  incrementIteration,
  processIterationResult,
} from './loopStateMachine.js';

describe.concurrent('createInitialContext', () => {
  it('should create context with correct starting values', () => {
    const context = createInitialContext(50, 3);

    expect(context.startingCoverage).toBe(50);
    expect(context.currentCoverage).toBe(50);
    expect(context.failureThreshold).toBe(3);
    expect(context.iteration).toBe(0);
    expect(context.consecutiveFailures).toBe(0);
    expect(context.commits).toEqual([]);
  });
});

describe.concurrent('incrementIteration', () => {
  it('should increment the iteration counter', () => {
    const context = createInitialContext(50, 3);

    const result = incrementIteration(context);

    expect(result.iteration).toBe(1);
  });

  it('should not mutate the original context', () => {
    const context = createInitialContext(50, 3);

    incrementIteration(context);

    expect(context.iteration).toBe(0);
  });
});

describe.concurrent('handleThresholdMet', () => {
  it('should return completed state with success', () => {
    const context = {
      ...createInitialContext(50, 3),
      iteration: 2,
      commits: [{ hash: 'abc', message: 'test', coverageAfter: 60 }],
    };

    const { state, context: newContext } = handleThresholdMet(context, 85);

    expect(state.status).toBe('completed');
    if (state.status === 'completed') {
      expect(state.result.success).toBe(true);
      expect(state.result.terminationReason).toBe('threshold_met');
      expect(state.result.finalCoverage).toBe(85);
      expect(state.result.startingCoverage).toBe(50);
      expect(state.result.totalIterations).toBe(2);
      expect(state.result.commits).toHaveLength(1);
    }
    expect(newContext).toBe(context); // Context unchanged
  });
});

describe.concurrent('handleSuccess', () => {
  it('should return running state and update context', () => {
    const context = {
      ...createInitialContext(50, 3),
      iteration: 1,
      consecutiveFailures: 2,
    };

    const { state, context: newContext } = handleSuccess(context, 65, 'def456');

    expect(state.status).toBe('running');
    expect(newContext.currentCoverage).toBe(65);
    expect(newContext.consecutiveFailures).toBe(0);
    expect(newContext.commits).toHaveLength(1);
    expect(newContext.commits[0]).toEqual({
      hash: 'def456',
      message: 'Iteration 1',
      coverageAfter: 65,
    });
  });

  it('should reset consecutive failures', () => {
    const context = {
      ...createInitialContext(50, 3),
      consecutiveFailures: 2,
      iteration: 1,
    };

    const { context: newContext } = handleSuccess(context, 65, 'abc');

    expect(newContext.consecutiveFailures).toBe(0);
  });

  it('should not mutate the original context', () => {
    const context = createInitialContext(50, 3);

    handleSuccess(context, 65, 'abc');

    expect(context.currentCoverage).toBe(50);
    expect(context.commits).toEqual([]);
  });
});

describe.concurrent('handleFailure', () => {
  it('should increment consecutive failures', () => {
    const context = createInitialContext(50, 3);

    const { context: newContext } = handleFailure(context);

    expect(newContext.consecutiveFailures).toBe(1);
  });

  it('should return running state when below threshold', () => {
    const context = {
      ...createInitialContext(50, 3),
      consecutiveFailures: 1,
    };

    const { state } = handleFailure(context);

    expect(state.status).toBe('running');
  });

  it('should return completed state when threshold reached', () => {
    const context = {
      ...createInitialContext(50, 3),
      consecutiveFailures: 2,
      iteration: 5,
      currentCoverage: 60,
    };

    const { state } = handleFailure(context);

    expect(state.status).toBe('completed');
    if (state.status === 'completed') {
      expect(state.result.success).toBe(false);
      expect(state.result.terminationReason).toBe('failure_threshold_reached');
      expect(state.result.finalCoverage).toBe(60);
      expect(state.result.totalIterations).toBe(5);
    }
  });

  it('should not mutate the original context', () => {
    const context = createInitialContext(50, 3);

    handleFailure(context);

    expect(context.consecutiveFailures).toBe(0);
  });
});

describe.concurrent('processIterationResult', () => {
  it('should dispatch threshold_met to handleThresholdMet', () => {
    const context = createInitialContext(50, 3);

    const { state } = processIterationResult(context, {
      outcome: 'threshold_met',
      coverage: 85,
    });

    expect(state.status).toBe('completed');
    if (state.status === 'completed') {
      expect(state.result.terminationReason).toBe('threshold_met');
    }
  });

  it('should dispatch success to handleSuccess', () => {
    const context = { ...createInitialContext(50, 3), iteration: 1 };

    const { state, context: newContext } = processIterationResult(context, {
      outcome: 'success',
      coverageAfter: 65,
      commitHash: 'abc123',
    });

    expect(state.status).toBe('running');
    expect(newContext.currentCoverage).toBe(65);
  });

  it('should dispatch test_failure to handleFailure', () => {
    const context = createInitialContext(50, 3);

    const { context: newContext } = processIterationResult(context, {
      outcome: 'test_failure',
      errorMessage: 'Tests failed',
    });

    expect(newContext.consecutiveFailures).toBe(1);
  });

  it('should dispatch claude_failure to handleFailure', () => {
    const context = createInitialContext(50, 3);

    const { context: newContext } = processIterationResult(context, {
      outcome: 'claude_failure',
      errorMessage: 'Claude failed',
    });

    expect(newContext.consecutiveFailures).toBe(1);
  });

  it('should dispatch error to handleFailure', () => {
    const context = createInitialContext(50, 3);

    const { context: newContext } = processIterationResult(context, {
      outcome: 'error',
      errorMessage: 'Something went wrong',
    });

    expect(newContext.consecutiveFailures).toBe(1);
  });
});
