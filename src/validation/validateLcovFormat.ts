import fs from 'node:fs';
import { parseLcovReport } from '~/coverage/parseLcovReport';
import { error, ok, type ValidationResult } from './ValidationResult';

/**
 * Validates that a file is in LCOV format by attempting to parse it.
 * This ensures the file not only contains LCOV markers but is structurally valid.
 */
export const validateLcovFormat = (filePath: string): ValidationResult => {
  if (!fs.existsSync(filePath)) {
    return error(
      "That file doesn't exist. Please provide a path to an existing file."
    );
  }

  const content = fs.readFileSync(filePath, 'utf-8');

  if (content.trim() === '') {
    return error('The file is empty. Please provide a valid LCOV file.');
  }

  // Attempt to parse the file to validate its structure
  try {
    const report = parseLcovReport(content);

    // Ensure the file contains at least one source file entry
    if (report.files.length === 0) {
      return error(
        'The file does not appear to be in LCOV format. No source file entries (SF:) found.'
      );
    }

    return ok();
  } catch (parseError) {
    return error(
      `The file could not be parsed as LCOV format: ${parseError instanceof Error ? parseError.message : String(parseError)}`
    );
  }
};
