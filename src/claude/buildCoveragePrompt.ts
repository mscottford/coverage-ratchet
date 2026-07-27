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
 * Renders the coverage prompt template. Supports the small subset of EJS
 * syntax the template file uses:
 *   - `<% if (name) { -%>...<% } -%>` conditional blocks that strip
 *     surrounding newlines when omitted.
 *   - `<%= name %>` value substitution.
 * Not a general-purpose EJS engine — kept minimal so the compiled binary
 * does not need to bundle ejs (whose ESM entry is not bundler-safe).
 */
const renderTemplate = (
  source: string,
  data: Record<string, unknown>
): string => {
  let result = source.replace(
    /<% if \((\w+)\) \{ -%>\n([\s\S]*?)<% \} -%>\n?/g,
    (_match, key, content) => (data[key] ? content : '')
  );
  result = result.replace(/<%=\s*(\w+)\s*%>/g, (_match, key) => {
    const value = data[key];
    return value == null ? '' : String(value);
  });
  return result;
};

/**
 * Builds a prompt for Claude to generate tests that improve coverage.
 *
 * @param options - Configuration for building the prompt
 * @returns The constructed prompt string
 */
export const buildCoveragePrompt = (
  options: BuildCoveragePromptOptions
): string => {
  const templateData = {
    coverageSummary: options.coverageSummary,
    testFilePattern: options.testFilePattern,
    testScriptPath: options.testScriptPath,
    bootstrapScriptPath: options.bootstrapScriptPath ?? null,
    testingGuidelines: options.testingGuidelines ?? null,
  };
  return renderTemplate(template, templateData);
};
