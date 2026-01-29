import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Reads the coverage prompt template at build time.
 * This macro is evaluated during bundling, so the template content
 * is inlined into the bundle - no runtime file I/O needed.
 */
export const readCoveragePromptTemplate = (): string => {
  const templatePath = join(__dirname, 'coverage-prompt.md.ejs');
  return readFileSync(templatePath, 'utf-8');
};
