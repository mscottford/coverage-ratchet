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

    const lcovContent = await readFile(options.coverageReportPath, 'utf-8');
    const coverageReport = parseLcovReport(lcovContent);
    const thresholdCheck = isCoverageThresholdMet(
      coverageReport,
      options.coverageThreshold
    );

    if (thresholdCheck.thresholdMet) {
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

    // Generate settings with hook configuration to restrict file operations to test files
    const settings = generateSettings({
      testFilePattern: options.testFilePattern,
    });
    const settingsPath = join(
      tmpdir(),
      `coverage-ratchet-settings-${Date.now()}.json`
    );
    await writeFile(settingsPath, JSON.stringify(settings, null, 2));

    const claudeResult = await invokeClaude({
      prompt,
      workingDirectory: options.workingDirectory,
      allowedTools: options.allowedTools,
      settingsPath,
    });

    if (!claudeResult.success) {
      await gitClean(options.workingDirectory);
      return {
        outcome: 'claude_failure',
        errorMessage: claudeResult.errorMessage,
      };
    }

    // Verify Claude's changes compile and tests pass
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

    const newLcovContent = await readFile(options.coverageReportPath, 'utf-8');
    const newCoverageReport = parseLcovReport(newLcovContent);
    const newCoverage = newCoverageReport.summary.lineCoveragePercent;

    if (newCoverage <= previousCoverage) {
      await gitClean(options.workingDirectory);
      return {
        outcome: 'error',
        errorMessage: `Coverage did not improve: was ${previousCoverage}%, now ${newCoverage}% (no improvement)`,
      };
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
