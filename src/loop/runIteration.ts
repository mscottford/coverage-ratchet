import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DEFAULT_ALLOWED_TOOLS,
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
import { runBootstrapScript } from '~/preflight/runBootstrapScript.js';
import { runTestScript } from '~/preflight/runTestScript.js';
import { noopLogger, noopTaskLogFactory } from '~/types/index.js';
import type { IterationOptions, IterationResult } from './types.js';

/**
 * Runs a single iteration of the coverage improvement loop.
 *
 * Each iteration:
 * 1. Reads existing coverage report (from previous test run)
 * 2. Checks if threshold is already met
 * 3. Invokes Claude to generate/improve tests
 * 4. Runs tests to verify changes
 * 5. Commits if tests pass, or reverts and re-runs tests if they fail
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
    // Read existing coverage report (from initial test run or previous iteration)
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
      testScriptPath: options.testScriptPath,
      bootstrapScriptPath: options.bootstrapScriptPath,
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

    // Build allowed tools list, including the test script
    // If allowedTools is specified, use it (replaces defaults)
    // Otherwise use defaults plus any additionalAllowedTools
    const baseTools = options.allowedTools ?? [
      ...DEFAULT_ALLOWED_TOOLS,
      ...(options.additionalAllowedTools ?? []),
    ];
    const allowedTools = [...baseTools, `Bash(${options.testScriptPath})`];

    log.message('Invoking Claude to improve test coverage...');
    const claudeResult = await invokeClaude({
      prompt,
      workingDirectory: options.workingDirectory,
      allowedTools,
      settingsPath,
      timeoutMs: options.claudeTimeoutMinutes * 60 * 1000,
      createTaskLog: taskLogFactory,
    });

    if (!claudeResult.success) {
      log.message('Claude invocation failed, reverting changes...');
      await gitClean(options.workingDirectory);

      // Run bootstrap script after revert (e.g., to reinstall dependencies)
      if (options.bootstrapScriptPath) {
        log.message('Running bootstrap script...');
        await runBootstrapScript({
          bootstrapScriptPath: options.bootstrapScriptPath,
          workingDirectory: options.workingDirectory,
        });
      }

      // Re-run tests after revert to regenerate coverage data for next iteration
      log.message('Re-running tests to regenerate coverage data...');
      await runTestScript({
        testScriptPath: options.testScriptPath,
        workingDirectory: options.workingDirectory,
        coverageReportPath: options.coverageReportPath,
        timeoutMs: options.testTimeoutMinutes * 60 * 1000,
      });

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
      timeoutMs: options.testTimeoutMinutes * 60 * 1000,
    });

    if (!verifyTestResult.success) {
      log.message('Tests failed, reverting changes...');
      await gitClean(options.workingDirectory);

      // Run bootstrap script after revert (e.g., to reinstall dependencies)
      if (options.bootstrapScriptPath) {
        log.message('Running bootstrap script...');
        await runBootstrapScript({
          bootstrapScriptPath: options.bootstrapScriptPath,
          workingDirectory: options.workingDirectory,
        });
      }

      // Re-run tests after revert to regenerate coverage data for next iteration
      log.message('Re-running tests to regenerate coverage data...');
      await runTestScript({
        testScriptPath: options.testScriptPath,
        workingDirectory: options.workingDirectory,
        coverageReportPath: options.coverageReportPath,
        timeoutMs: options.testTimeoutMinutes * 60 * 1000,
      });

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

    if (newCoverage > previousCoverage) {
      log.message(
        `✓ Coverage improved: ${previousCoverage.toFixed(1)}% → ${newCoverage.toFixed(1)}%`
      );
    } else {
      log.message(
        `Coverage unchanged: ${previousCoverage.toFixed(1)}% → ${newCoverage.toFixed(1)}%`
      );
    }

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
      authorName: options.commitAuthorName,
      authorEmail: options.commitAuthorEmail,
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
