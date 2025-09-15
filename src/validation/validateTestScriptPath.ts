import fs from 'node:fs';

export const validateTestScriptPath = (testScriptPath: string | undefined) => {
  if (!testScriptPath) {
    return 'Please enter a path.';
  }

  if (!fs.existsSync(testScriptPath)) {
    return "That file doesn't exist. Please provide a path to an existing file.";
  }

  const stats = fs.statSync(testScriptPath);
  if (!stats.isFile()) {
    return "That path isn't a file. Please provide a path to a file.";
  }

  try {
    fs.accessSync(testScriptPath, fs.constants.X_OK);
  } catch {
    return "That file isn't executable. Please make it executable or provide a different file.";
  }

  return undefined;
};
