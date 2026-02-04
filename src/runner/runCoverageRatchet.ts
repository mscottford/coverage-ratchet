import { gitPush } from '~/git/index';
import { createPullRequest } from '~/github/index';
import { runImprovementLoop } from '~/loop/index';
import type { LoopResult } from '~/loop/types';
import { generatePrDescription, generateRunSummary } from '~/output/index';
import { runPreflightChecks } from '~/preflight/runPreflightChecks';
import { setupEnvironment } from '~/setup/setupEnvironment';
import {
  type Logger,
  noopLogger,
  noopTaskLogFactory,
  type ProjectOptions,
  type TaskLog,
  type TaskLogFactory,
} from '~/types/index';

interface PublishChangesOptions {
  workingDirectory: string;
  branchName: string;
  baseBranch: string;
  loopResult: LoopResult;
  publishLog: TaskLog;
}

interface PublishChangesResult {
  prUrl?: string;
}

/**
 * Pushes changes to remote and creates a pull request.
 */
const publishChanges = async ({
  workingDirectory,
  branchName,
  baseBranch,
  loopResult,
  publishLog,
}: PublishChangesOptions): Promise<PublishChangesResult> => {
  publishLog.message('Pushing changes...');
  const pushResult = await gitPush({
    repoPath: workingDirectory,
    branchName,
  });

  if (!pushResult.success) {
    publishLog.error('Failed to push changes');
    return {};
  }

  publishLog.message('Creating pull request...');
  const prDescription = generatePrDescription({
    startingCoverage: loopResult.startingCoverage,
    finalCoverage: loopResult.finalCoverage,
    commits: loopResult.commits,
  });

  const prResult = await createPullRequest({
    repoPath: workingDirectory,
    title: `Improve test coverage from ${loopResult.startingCoverage}% to ${loopResult.finalCoverage}%`,
    body: prDescription,
    baseBranch,
  });

  if (prResult.success) {
    publishLog.success('Pull request created');
    return { prUrl: prResult.prUrl };
  }

  publishLog.error('Failed to create pull request');
  return {};
};

export interface RunResult {
  success: boolean;
  loopResult?: LoopResult;
  prUrl?: string;
  summary: string;
  errorMessage?: string;
}

interface RunCoverageRatchetOptions {
  projectOptions: ProjectOptions;
  /** Factory for creating TaskLog instances for progress output */
  createTaskLog?: TaskLogFactory;
  /** Logger for plain progress messages */
  logger?: Logger;
}

/**
 * Main orchestrator for the coverage ratchet workflow.
 *
 * Runs through all phases:
 * 1. Preflight checks
 * 2. Environment setup
 * 3. Improvement loop
 * 4. Git push (if configured)
 * 5. PR creation (if configured)
 * 6. Summary generation
 *
 * @param options - Configuration for the run
 * @returns Result of the complete run
 */
export const runCoverageRatchet = async ({
  projectOptions,
  createTaskLog,
  logger,
}: RunCoverageRatchetOptions): Promise<RunResult> => {
  const taskLogFactory = createTaskLog ?? noopTaskLogFactory;
  const log = logger ?? noopLogger;

  // Phase 1: Preflight checks
  const preflightLog = taskLogFactory({
    title: 'Preflight checks',
    retainLog: true,
  });
  const preflightResult = await runPreflightChecks({
    projectPath: projectOptions.projectPath,
    branchName: projectOptions.branchName,
    continueExisting: projectOptions.continueExisting,
    useWorktree: projectOptions.useWorktree,
    createPullRequest: projectOptions.createPullRequest,
    testingGuidelinesPath: projectOptions.testingGuidelinesPath,
    taskLog: preflightLog,
  });

  if (!preflightResult.success) {
    const errorMessage = preflightResult.errors.join('\n');
    return {
      success: false,
      summary: `Preflight checks failed:\n${errorMessage}`,
      errorMessage,
    };
  }

  // Phase 2: Environment setup
  const setupLog = taskLogFactory({
    title: 'Environment setup',
    retainLog: true,
  });
  const setupResult = await setupEnvironment({
    projectPath: projectOptions.projectPath,
    branchName: projectOptions.branchName,
    useWorktree: projectOptions.useWorktree,
    continueExisting: projectOptions.continueExisting,
    bootstrapScriptPath: projectOptions.bootstrapScriptPath,
    taskLog: setupLog,
  });

  if (!setupResult.success) {
    setupLog.error('Environment setup failed');
    return {
      success: false,
      summary: `Environment setup failed: ${setupResult.errorMessage}`,
      errorMessage: setupResult.errorMessage,
    };
  }
  setupLog.success('Environment setup complete');

  const workingDirectory = setupResult.workingDirectory;

  // Phase 3: Improvement loop
  const loopResult = await runImprovementLoop({
    workingDirectory,
    testScriptPath: projectOptions.testScriptPath,
    coverageReportPath: projectOptions.coverageResultsFilePath,
    coverageThreshold: projectOptions.coverageThreshold,
    failureThreshold: projectOptions.failureThreshold,
    testFilePattern: projectOptions.testFilePattern,
    testTimeoutMinutes: projectOptions.testTimeoutMinutes,
    claudeTimeoutMinutes: projectOptions.claudeTimeoutMinutes,
    commitAuthorName: projectOptions.commitAuthorName,
    commitAuthorEmail: projectOptions.commitAuthorEmail,
    bootstrapScriptPath: projectOptions.bootstrapScriptPath,
    testingGuidelines:
      preflightResult.checkResults.testingGuidelines?.success === true
        ? preflightResult.checkResults.testingGuidelines.content
        : undefined,
    allowedTools: projectOptions.allowedTools,
    additionalAllowedTools: projectOptions.additionalAllowedTools,
    createTaskLog: taskLogFactory,
    logger: log,
  });

  let prUrl: string | undefined;

  // Phase 4: Git push and PR creation (if successful and enabled)
  if (loopResult.success && loopResult.commits.length > 0) {
    if (projectOptions.createPullRequest) {
      const publishLog = taskLogFactory({
        title: 'Publishing changes',
        retainLog: true,
      });

      const publishResult = await publishChanges({
        workingDirectory,
        branchName: projectOptions.branchName,
        baseBranch: projectOptions.baseBranch,
        loopResult,
        publishLog,
      });

      prUrl = publishResult.prUrl;
    }
  }

  // Phase 5: Generate summary
  const summary = generateRunSummary({
    startingCoverage: loopResult.startingCoverage,
    finalCoverage: loopResult.finalCoverage,
    commits: loopResult.commits,
    success: loopResult.success,
    terminationReason: loopResult.terminationReason,
    prUrl,
  });

  return {
    success: loopResult.success,
    loopResult,
    prUrl,
    summary,
  };
};
