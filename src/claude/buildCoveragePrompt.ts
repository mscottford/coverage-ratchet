interface BuildCoveragePromptOptions {
  /** The coverage summary formatted for the prompt */
  coverageSummary: string;
  /** The glob pattern for test files */
  testFilePattern: string;
  /** Optional testing guidelines content */
  testingGuidelines?: string;
}

/**
 * Builds a prompt for Claude to generate tests that improve coverage.
 *
 * @param options - Configuration for building the prompt
 * @returns The constructed prompt string
 */
export const buildCoveragePrompt = (
  options: BuildCoveragePromptOptions
): string => {
  const { coverageSummary, testFilePattern, testingGuidelines } = options;

  const lines: string[] = [];

  // Base instructions
  lines.push('# Task: Improve Test Coverage');
  lines.push('');
  lines.push(
    'Your goal is to improve the test coverage for this project by writing new tests for uncovered code.'
  );
  lines.push('');

  // Constraints
  lines.push('## Constraints');
  lines.push('');
  lines.push(
    `- You may ONLY create or modify files matching the pattern: \`${testFilePattern}\``
  );
  lines.push('- Do NOT modify any source code files, only test files');
  lines.push('- Focus on the files and lines with the lowest coverage first');
  lines.push(
    '- Write meaningful tests that actually exercise the uncovered code paths'
  );
  lines.push(
    '- After writing tests, commit your changes with a descriptive message'
  );
  lines.push('');

  // Testing guidelines if provided
  if (testingGuidelines) {
    lines.push('## Testing Guidelines');
    lines.push('');
    lines.push(testingGuidelines);
    lines.push('');
  }

  // Coverage summary
  lines.push('## Current Coverage Status');
  lines.push('');
  lines.push(coverageSummary);
  lines.push('');

  // Final instruction
  lines.push('## Instructions');
  lines.push('');
  lines.push(
    'Analyze the coverage report above and write tests to improve coverage for the files with the lowest coverage. Start with the most impactful changes that will increase the overall coverage percentage.'
  );

  return lines.join('\n');
};
