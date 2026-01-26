import fs from 'node:fs';

export const validateCoverageResultsFilePath = (
  filePath: string | undefined
) => {
  if (!filePath) {
    return 'Please enter a path.';
  }

  if (!fs.existsSync(filePath)) {
    return "That file doesn't exist. Please provide a path to an existing file.";
  }

  const stats = fs.statSync(filePath);
  if (!stats.isFile()) {
    return "That path isn't a file. Please provide a path to a file.";
  }

  try {
    // Attempt to actually read from the file
    fs.readFileSync(filePath);
  } catch {
    return "That file isn't readable. Please provide a file that can be read.";
  }

  return undefined;
};
