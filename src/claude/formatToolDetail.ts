/**
 * Truncates a string to the specified length, adding ellipsis if truncated.
 */
export const truncate = (value: string, maxLength: number): string =>
  value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;

/**
 * Configuration for formatting tool details.
 * Maps the input property name to extract, with an optional transform function.
 */
interface ToolFormatterConfig {
  property: string;
  transform?: (value: string) => string;
}

/**
 * Tool formatter configurations keyed by tool name.
 * Each entry specifies which input property to display and how to format it.
 */
export const toolFormatters: Record<string, ToolFormatterConfig> = {
  Bash: { property: 'command', transform: (cmd) => truncate(cmd, 100) },
  Read: { property: 'file_path' },
  Write: { property: 'file_path' },
  Edit: { property: 'file_path' },
  Task: { property: 'description' },
  Glob: { property: 'pattern' },
  Grep: { property: 'pattern' },
};

/**
 * Formats tool usage details for display.
 * Shows relevant parameters for common tools like Bash, Read, Write, Edit.
 */
export const formatToolDetail = (
  toolName: string,
  input: Record<string, string | undefined> | undefined
): string => {
  const config = toolFormatters[toolName];

  if (config && input) {
    const value = input[config.property];
    if (value) {
      const displayValue = config.transform ? config.transform(value) : value;
      return `${toolName}: ${displayValue}`;
    }
  }

  return `Using tool: ${toolName}`;
};
