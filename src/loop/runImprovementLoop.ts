import { readFile } from 'node:fs/promises';
import { parseLcovReport } from '~/coverage/index.js';
import { runTestScript } from '~/preflight/runTestScript.js';
import { noopTaskLogFactory } from '~/types/index.js';
import {
  createInitialContext,
  incrementIteration,
  processIterationResult,
} from './loopStateMachine.js';
import { runIteration } from './runIteration.js';
import type { LoopOptions, LoopResult } from './types.js';

/**
 * Runs the main coverage improvement loop.
 *
 * The loop continues until:
 * - The coverage threshold is met
 * - The failure threshold is reached (consecutive failures)
 *
 * @param options - Configuration for the improvement loop
 * @returns Final result of the loop including all commits made
 */
export const runImprovementLoop = async (
  options: LoopOptions
): Promise<LoopResult> => {
  const createTaskLog = options.createTaskLog ?? noopTaskLogFactory;

  // Get starting coverage
  const initialTestResult = await runTestScript({
    testScriptPath: options.testScriptPath,
    workingDirectory: options.workingDirectory,
    coverageReportPath: options.coverageReportPath,
  });

  if (!initialTestResult.success) {
    return {
      success: false,
      finalCoverage: 0,
      startingCoverage: 0,
      totalIterations: 0,
      commits: [],
      terminationReason: 'error',
      errorMessage: `Initial test run failed: ${initialTestResult.errorMessage}`,
    };
  }

  const initialLcovContent = await readFile(
    options.coverageReportPath,
    'utf-8'
  );
  const initialCoverageReport = parseLcovReport(initialLcovContent);
  const startingCoverage = initialCoverageReport.summary.lineCoveragePercent;

  // Initialize state machine
  let context = createInitialContext(
    startingCoverage,
    options.failureThreshold
  );

  // Main loop - runs while state machine is in 'running' state
  while (true) {
    context = incrementIteration(context);

    const taskLog = createTaskLog({
      title: `Iteration ${context.iteration}`,
      retainLog: true,
    });

    const iterationResult = await runIteration({
      loopOptions: options,
      previousCoverage: context.currentCoverage,
      iterationNumber: context.iteration,
      taskLog,
    });

    const { state, context: newContext } = processIterationResult(
      context,
      iterationResult
    );
    context = newContext;

    if (state.status === 'completed') {
      return state.result;
    }
  }
};
