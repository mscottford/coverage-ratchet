interface GenerateCommitMessageOptions {
  /** Previous coverage percentage before changes */
  previousCoverage: number;
  /** Current coverage percentage after changes */
  currentCoverage: number;
  /** List of test files that were changed */
  filesChanged: string[];
}

/**
 * Generates a git commit message for test coverage improvements.
 *
 * @param options - Information about the coverage changes
 * @returns A formatted git commit message
 */
export const generateCommitMessage = (
  options: GenerateCommitMessageOptions
): string => {
  const { previousCoverage, currentCoverage, filesChanged } = options;
  const improvement = currentCoverage - previousCoverage;

  // Subject line
  let subject: string;
  if (improvement > 0) {
    subject = `Add tests to increase coverage from ${previousCoverage}% to ${currentCoverage}%`;
  } else if (improvement === 0) {
    subject = `Add tests (coverage unchanged at ${currentCoverage}%)`;
  } else {
    subject = `Update tests (coverage: ${previousCoverage}% → ${currentCoverage}%)`;
  }

  // Truncate subject if too long
  if (subject.length > 72) {
    subject = `Add tests to increase coverage by ${improvement}%`;
  }

  const lines: string[] = [subject, ''];

  // Body
  if (improvement > 0) {
    lines.push(`Coverage increase: +${improvement} percentage points`);
  } else if (improvement === 0) {
    lines.push('Coverage maintained at current level.');
  } else {
    lines.push(`Coverage change: ${improvement} percentage points`);
  }

  lines.push('');

  // Files changed
  if (filesChanged.length === 1) {
    const fileName = filesChanged[0].split('/').pop() || filesChanged[0];
    lines.push(`Modified: ${fileName}`);
  } else {
    lines.push(`Modified ${filesChanged.length} test files:`);
    for (const file of filesChanged.slice(0, 10)) {
      const fileName = file.split('/').pop() || file;
      lines.push(`  - ${fileName}`);
    }
    if (filesChanged.length > 10) {
      lines.push(`  ... and ${filesChanged.length - 10} more`);
    }
  }

  return lines.join('\n');
};
