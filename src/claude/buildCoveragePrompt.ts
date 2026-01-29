interface BuildCoveragePromptOptions {
  /** The coverage summary formatted for the prompt */
  coverageSummary: string;
  /** The glob pattern for test files */
  testFilePattern: string;
  /** Path to the test script that runs tests and generates coverage */
  testScriptPath: string;
  /** Optional path to the bootstrap script that sets up the environment */
  bootstrapScriptPath?: string;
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
  const {
    coverageSummary,
    testFilePattern,
    testScriptPath,
    bootstrapScriptPath,
    testingGuidelines,
  } = options;

  const lines: string[] = [];

  // Base instructions
  lines.push('# Task: Improve Test Coverage');
  lines.push('');
  lines.push(
    'Your goal is to improve the test coverage for this project by writing new tests for uncovered code.'
  );
  lines.push('');

  // Test execution information
  lines.push('## Test Execution');
  lines.push('');
  lines.push(
    `Run the test script to verify your changes: \`${testScriptPath}\``
  );
  lines.push('');
  if (bootstrapScriptPath) {
    lines.push(
      `If you need to set up the environment first, run: \`${bootstrapScriptPath}\``
    );
    lines.push('');
  }

  // Constraints
  lines.push('## Constraints');
  lines.push('');
  lines.push(
    `- You may ONLY create or modify files matching the pattern: \`${testFilePattern}\``
  );
  lines.push('- Do NOT modify any source code files, only test files');
  lines.push(
    '- **IMPORTANT: Stop after creating or updating a single test file.** Do not continue to other files.'
  );
  lines.push(
    '- Select a random file from those with low coverage (do not always pick the lowest)'
  );
  lines.push(
    '- Write meaningful tests that actually exercise the uncovered code paths'
  );
  lines.push(
    '- After writing tests, run the test script to verify they pass. If tests fail, fix them before stopping.'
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
    'Analyze the coverage report above and randomly select ONE file from those with low coverage. Do not always pick the file with the absolute lowest coverage - vary your selection among files that need improvement. Write tests for that ONE file only, then stop. Do not proceed to other files - the system will run your tests and call you again if more coverage is needed.'
  );

  return lines.join('\n');
};
