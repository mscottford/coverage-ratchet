import ejs from 'ejs';
// @ts-expect-error - macro import attribute not recognized by TypeScript
import { readCoveragePromptTemplate } from './macros.ts' with { type: 'macro' };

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

// Template is inlined at build time via macro
const template = readCoveragePromptTemplate();

/**
 * Builds a prompt for Claude to generate tests that improve coverage.
 *
 * @param options - Configuration for building the prompt
 * @returns The constructed prompt string
 */
export const buildCoveragePrompt = (
  options: BuildCoveragePromptOptions
): string => {
  // Ensure all optional properties are explicitly set for EJS template
  const templateData = {
    coverageSummary: options.coverageSummary,
    testFilePattern: options.testFilePattern,
    testScriptPath: options.testScriptPath,
    bootstrapScriptPath: options.bootstrapScriptPath ?? null,
    testingGuidelines: options.testingGuidelines ?? null,
  };
  return ejs.render(template, templateData);
};
