import { readFile } from 'node:fs/promises';
import {
  buildCoveragePrompt,
  generateCommitMessage,
  invokeClaude,
} from '~/claude/index.js';
import {
  generateCoverageSummary,
  isCoverageThresholdMet,
  parseLcovReport,
} from '~/coverage/index.js';
import { gitClean, gitCommit, gitGetChangedFiles } from '~/git/index.js';
import { runTestScript } from '~/preflight/runTestScript.js';
import type { IterationResult, LoopOptions } from './types.js';

interface RunIterationOptions {
  options: LoopOptions;
  previousCoverage: number;
}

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
  iterationOptions: RunIterationOptions
): Promise<IterationResult> => {
  const { options, previousCoverage } = iterationOptions;

  try {
    // Step 1: Run tests to get current coverage
    const initialTestResult = await runTestScript({
      testScriptPath: options.testScriptPath,
      workingDirectory: options.workingDirectory,
      coverageReportPath: options.coverageReportPath,
    });

    if (!initialTestResult.success) {
      return {
        outcome: 'error',
        errorMessage: `Initial test run failed: ${initialTestResult.errorMessage}`,
      };
    }

    // Step 2: Parse coverage report
    const lcovContent = await readFile(options.coverageReportPath, 'utf-8');
    const coverageReport = parseLcovReport(lcovContent);
    const thresholdCheck = isCoverageThresholdMet(
      coverageReport,
      options.coverageThreshold
    );

    // Step 3: Check if threshold is already met
    if (thresholdCheck.thresholdMet) {
      return {
        outcome: 'threshold_met',
        coverage: thresholdCheck.currentCoverage,
      };
    }

    // Step 4: Generate coverage summary for Claude
    const coverageSummary = generateCoverageSummary(
      coverageReport,
      options.coverageThreshold
    );

    // Step 5: Build prompt and invoke Claude
    const prompt = buildCoveragePrompt({
      coverageSummary,
      testFilePattern: options.testFilePattern,
      testingGuidelines: options.testingGuidelines,
    });

    const claudeResult = await invokeClaude({
      prompt,
      workingDirectory: options.workingDirectory,
    });

    if (!claudeResult.success) {
      await gitClean(options.workingDirectory);
      return {
        outcome: 'claude_failure',
        errorMessage: claudeResult.errorMessage,
      };
    }

    // Step 6: Run tests again to verify Claude's changes
    const verifyTestResult = await runTestScript({
      testScriptPath: options.testScriptPath,
      workingDirectory: options.workingDirectory,
      coverageReportPath: options.coverageReportPath,
    });

    if (!verifyTestResult.success) {
      await gitClean(options.workingDirectory);
      return {
        outcome: 'test_failure',
        errorMessage: `Tests failed after Claude changes: ${verifyTestResult.errorMessage}`,
      };
    }

    // Step 7: Check new coverage
    const newLcovContent = await readFile(options.coverageReportPath, 'utf-8');
    const newCoverageReport = parseLcovReport(newLcovContent);
    const newCoverage = newCoverageReport.summary.lineCoveragePercent;

    // Step 8: Check if coverage improved
    if (newCoverage <= previousCoverage) {
      await gitClean(options.workingDirectory);
      return {
        outcome: 'error',
        errorMessage: `Coverage did not improve: was ${previousCoverage}%, now ${newCoverage}% (no improvement)`,
      };
    }

    // Step 9: Get changed files and commit
    const changedFiles = await gitGetChangedFiles(
      options.workingDirectory,
      options.testFilePattern
    );

    const commitMessage = generateCommitMessage({
      previousCoverage,
      currentCoverage: newCoverage,
      filesChanged: changedFiles,
    });

    const commitResult = await gitCommit({
      repoPath: options.workingDirectory,
      message: commitMessage,
    });

    if (!commitResult.success) {
      return {
        outcome: 'error',
        errorMessage: `Failed to commit changes: ${commitResult.errorMessage}`,
      };
    }

    return {
      outcome: 'success',
      coverageAfter: newCoverage,
      commitHash: commitResult.commitHash,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      outcome: 'error',
      errorMessage,
    };
  }
};
