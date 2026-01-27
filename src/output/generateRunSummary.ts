import type { CommitInfo, LoopResult } from '~/loop/types.js';

interface GenerateRunSummaryOptions {
  /** Starting coverage percentage */
  startingCoverage: number;
  /** Final coverage percentage */
  finalCoverage: number;
  /** List of commits made */
  commits: CommitInfo[];
  /** Whether the run was successful */
  success: boolean;
  /** Reason for termination */
  terminationReason: LoopResult['terminationReason'];
  /** URL of the created pull request (if any) */
  prUrl?: string;
}

/**
 * Generates a human-readable summary of the coverage improvement run.
 *
 * @param options - Information about the completed run
 * @returns Formatted summary string
 */
export const generateRunSummary = (
  options: GenerateRunSummaryOptions
): string => {
  const {
    startingCoverage,
    finalCoverage,
    commits,
    success,
    terminationReason,
    prUrl,
  } = options;

  const improvement = finalCoverage - startingCoverage;
  const lines: string[] = [];

  // Header
  lines.push('');
  lines.push('═'.repeat(50));
  lines.push('  Coverage Ratchet - Run Summary');
  lines.push('═'.repeat(50));
  lines.push('');

  // Status
  if (success) {
    if (terminationReason === 'threshold_met') {
      lines.push('✓ Success: Coverage threshold met!');
    } else {
      lines.push('✓ Complete: Coverage improved.');
    }
  } else {
    if (terminationReason === 'failure_threshold_reached') {
      lines.push('✗ Stopped: Unable to make further improvements.');
    } else {
      lines.push('✗ Failed: An error occurred.');
    }
  }

  lines.push('');

  // Coverage stats
  lines.push('Coverage:');
  lines.push(`  Starting:    ${startingCoverage}%`);
  lines.push(`  Final:       ${finalCoverage}%`);
  lines.push(`  Improvement: +${improvement} percentage points`);
  lines.push('');

  // Commits
  if (commits.length > 0) {
    lines.push(`Commits made: ${commits.length}`);
    for (const commit of commits) {
      lines.push(`  • ${commit.hash.slice(0, 7)} - ${commit.coverageAfter}%`);
    }
    lines.push('');
  } else {
    lines.push('No commits made.');
    lines.push('');
  }

  // PR URL
  if (prUrl) {
    lines.push('Pull Request:');
    lines.push(`  ${prUrl}`);
    lines.push('');
  }

  lines.push('─'.repeat(50));

  return lines.join('\n');
};
