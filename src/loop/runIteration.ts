import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildCoveragePrompt,
  generateCommitMessage,
  generateSettings,
  invokeClaude,
} from '~/claude/index.js';
import {
  generateCoverageSummary,
  isCoverageThresholdMet,
  parseLcovReport,
} from '~/coverage/index.js';
import { gitClean, gitCommit, gitGetChangedFiles } from '~/git/index.js';
import { runTestScript } from '~/preflight/runTestScript.js';
import { noopLogger, noopTaskLogFactory } from '~/types/index.js';
import type { IterationOptions, IterationResult } from './types.js';

/**
 * Runs a single iteration of the coverage improvement loop.
 *
 * Each iteration:
 * 1. Runs tests to get current coverage
 * 2. Checks if threshold is already met
 * 3. Invokes Claude to generate/improve tests
 * 4. Runs tests again to verify changes
 * 5. Commits if coverage improved, or reverts if not
 *
 * @param options - Configuration for the iteration
 * @returns Result of the iteration
 */
export const runIteration = async (
  iterationOptions: IterationOptions
): Promise<IterationResult> => {
  const {
    loopOptions: options,
    previousCoverage,
    logger,
    createTaskLog,
  } = iterationOptions;
  const log = logger ?? noopLogger;
  const taskLogFactory = createTaskLog ?? noopTaskLogFactory;

  try {
    log.message('Running tests...');
    const initialTestResult = await runTestScript({
      testScriptPath: options.testScriptPath,
      workingDirectory: options.workingDirectory,
      coverageReportPath: options.coverageReportPath,
    });

    if (!initialTestResult.success) {
      log.error('Initial test run failed');
      return {
        outcome: 'error',
        errorMessage: `Initial test run failed: ${initialTestResult.errorMessage}`,
      };
    }

    const lcovContent = await readFile(options.coverageReportPath, 'utf-8');
    const coverageReport = parseLcovReport(lcovContent);
    const thresholdCheck = isCoverageThresholdMet(
      coverageReport,
      options.coverageThreshold
    );

    log.message(
      `Current coverage: ${thresholdCheck.currentCoverage.toFixed(1)}% (target: ${options.coverageThreshold}%)`
    );

    if (thresholdCheck.thresholdMet) {
      log.success('Coverage threshold met!');
      return {
        outcome: 'threshold_met',
        coverage: thresholdCheck.currentCoverage,
      };
    }

    const coverageSummary = generateCoverageSummary(
      coverageReport,
      options.coverageThreshold
    );

    const prompt = buildCoveragePrompt({
      coverageSummary,
      testFilePattern: options.testFilePattern,
      testingGuidelines: options.testingGuidelines,
    });

    const settings = generateSettings({
      testFilePattern: options.testFilePattern,
    });
    const settingsPath = join(
      tmpdir(),
      `coverage-ratchet-settings-${Date.now()}.json`
    );
    await writeFile(settingsPath, JSON.stringify(settings, null, 2));

    log.message('Invoking Claude to improve test coverage...');
    const claudeResult = await invokeClaude({
      prompt,
      workingDirectory: options.workingDirectory,
      allowedTools: options.allowedTools,
      settingsPath,
      createTaskLog: taskLogFactory,
    });

    if (!claudeResult.success) {
      log.message('Claude invocation failed, reverting changes...');
      await gitClean(options.workingDirectory);
      log.error('Claude failed');
      return {
        outcome: 'claude_failure',
        errorMessage: claudeResult.errorMessage,
      };
    }
    log.message('✓ Claude completed');

    log.message('Verifying tests pass with new changes...');
    const verifyTestResult = await runTestScript({
      testScriptPath: options.testScriptPath,
      workingDirectory: options.workingDirectory,
      coverageReportPath: options.coverageReportPath,
    });

    if (!verifyTestResult.success) {
      log.message('Tests failed, reverting changes...');
      await gitClean(options.workingDirectory);
      log.error('Tests failed after changes');
      return {
        outcome: 'test_failure',
        errorMessage: `Tests failed after Claude changes: ${verifyTestResult.errorMessage}`,
      };
    }
    log.message('✓ Tests pass');

    const newLcovContent = await readFile(options.coverageReportPath, 'utf-8');
    const newCoverageReport = parseLcovReport(newLcovContent);
    const newCoverage = newCoverageReport.summary.lineCoveragePercent;

    if (newCoverage <= previousCoverage) {
      log.message(
        `Coverage did not improve (${previousCoverage.toFixed(1)}% → ${newCoverage.toFixed(1)}%), reverting...`
      );
      await gitClean(options.workingDirectory);
      log.error('No coverage improvement');
      return {
        outcome: 'error',
        errorMessage: `Coverage did not improve: was ${previousCoverage}%, now ${newCoverage}% (no improvement)`,
      };
    }

    log.message(
      `✓ Coverage improved: ${previousCoverage.toFixed(1)}% → ${newCoverage.toFixed(1)}%`
    );

    const changedFiles = await gitGetChangedFiles(
      options.workingDirectory,
      options.testFilePattern
    );

    const commitMessage = generateCommitMessage({
      previousCoverage,
      currentCoverage: newCoverage,
      filesChanged: changedFiles,
    });

    log.message('Creating commit...');
    const commitResult = await gitCommit({
      repoPath: options.workingDirectory,
      message: commitMessage,
    });

    if (!commitResult.success) {
      log.error('Failed to commit');
      return {
        outcome: 'error',
        errorMessage: `Failed to commit changes: ${commitResult.errorMessage}`,
      };
    }

    log.success(`Committed: ${commitResult.commitHash.slice(0, 7)}`);
    return {
      outcome: 'success',
      coverageAfter: newCoverage,
      commitHash: commitResult.commitHash,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    log.error(errorMessage);
    return {
      outcome: 'error',
      errorMessage,
    };
  }
};
