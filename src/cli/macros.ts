import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Reads the package version at build time.
 * This macro is evaluated during bundling, so the version
 * is inlined into the bundle - no runtime file I/O needed.
 */
export const getPackageVersion = (): string => {
  const packagePath = join(__dirname, '../../package.json');
  const packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
  const version = packageJson?.version;

  if (typeof version !== 'string' || version.length === 0) {
    throw new Error(
      `Invalid or missing "version" field in package.json at ${packagePath}`,
    );
  }

  return version;
};
