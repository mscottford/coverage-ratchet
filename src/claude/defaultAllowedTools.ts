/**
 * Default set of Claude CLI tools allowed for test coverage improvement.
 *
 * These tools enable Claude to:
 * - Read files to understand code structure (Read)
 * - Create new test files (Write)
 * - Modify existing test files (Edit)
 * - Search for files and code patterns (Glob, Grep)
 * - Run test commands (Bash patterns for npm/pnpm/yarn)
 */
export const DEFAULT_ALLOWED_TOOLS = [
  'Read',
  'Write',
  'Edit',
  'Glob',
  'Grep',
  'Bash(npm test*)',
  'Bash(pnpm test*)',
  'Bash(yarn test*)',
  'Bash(npx vitest*)',
  'Bash(pnpm vitest*)',
] as const;

export type DefaultAllowedTool = (typeof DEFAULT_ALLOWED_TOOLS)[number];
