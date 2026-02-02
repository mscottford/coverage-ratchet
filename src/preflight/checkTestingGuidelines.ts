import fs from 'node:fs';

export type TestingGuidelinesCheckResult =
  | { success: true; content: string }
  | { success: false; errorMessage: string };

/**
 * Checks if the testing guidelines file exists and is readable.
 * Returns success with the file content if readable, or an error message if not.
 */
export const checkTestingGuidelines = ({
  testingGuidelinesPath,
}: {
  testingGuidelinesPath: string;
}): TestingGuidelinesCheckResult => {
  try {
    const content = fs.readFileSync(testingGuidelinesPath, 'utf-8');
    return {
      success: true,
      content,
    };
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      if (error.code === 'ENOENT') {
        return {
          success: false,
          errorMessage: `Testing guidelines file not found: ${testingGuidelinesPath}`,
        };
      }
      if (error.code === 'EACCES') {
        return {
          success: false,
          errorMessage: `Testing guidelines file not readable (permission denied): ${testingGuidelinesPath}`,
        };
      }
    }
    return {
      success: false,
      errorMessage: `Failed to read testing guidelines file: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
};
