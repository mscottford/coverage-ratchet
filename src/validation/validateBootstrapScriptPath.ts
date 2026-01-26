import { constants } from 'node:fs';
import fs from 'node:fs/promises';

export const validateBootstrapScriptPath = async (
  bootstrapScriptPath: string | undefined
): Promise<string | undefined> => {
  // Bootstrap script is optional - empty values are valid
  if (!bootstrapScriptPath) {
    return undefined;
  }

  try {
    const stats = await fs.stat(bootstrapScriptPath);
    if (!stats.isFile()) {
      return "That path isn't a file. Please provide a path to a file.";
    }
  } catch {
    return "That file doesn't exist. Please provide a path to an existing file.";
  }

  try {
    await fs.access(bootstrapScriptPath, constants.X_OK);
  } catch {
    return "That file isn't executable. Please make it executable or provide a different file.";
  }

  return undefined;
};
