import { error, ok, type ValidationResult } from './ValidationResult.js';

/**
 * Validates a Git branch name according to Git's naming rules.
 * See: https://git-scm.com/docs/git-check-ref-format
 */
export const validateBranchName = (
  branchName: string | undefined
): ValidationResult => {
  if (!branchName || branchName.trim() === '') {
    return error('Please enter a branch name.');
  }

  const trimmed = branchName.trim();

  // Cannot start with a dot
  if (trimmed.startsWith('.')) {
    return error('Branch name cannot start with a dot.');
  }

  // Cannot end with a dot
  if (trimmed.endsWith('.')) {
    return error('Branch name cannot end with a dot.');
  }

  // Cannot start with a hyphen
  if (trimmed.startsWith('-')) {
    return error('Branch name cannot start with a hyphen.');
  }

  // Cannot contain consecutive dots
  if (trimmed.includes('..')) {
    return error('Branch name cannot contain consecutive dots (..).');
  }

  // Cannot contain spaces
  if (trimmed.includes(' ')) {
    return error('Branch name cannot contain spaces.');
  }

  // Cannot contain certain invalid characters
  const invalidChars = ['~', '^', ':', '?', '*', '[', '\\'];
  for (const char of invalidChars) {
    if (trimmed.includes(char)) {
      return error(`Branch name contains invalid character: ${char}`);
    }
  }

  // Cannot end with .lock
  if (trimmed.endsWith('.lock')) {
    return error('Branch name cannot end with .lock.');
  }

  // Cannot contain @{
  if (trimmed.includes('@{')) {
    return error('Branch name cannot contain the sequence @{.');
  }

  // Cannot be just @
  if (trimmed === '@') {
    return error('Branch name cannot be just @.');
  }

  // Cannot end with a slash
  if (trimmed.endsWith('/')) {
    return error('Branch name cannot end with a slash.');
  }

  // Cannot contain consecutive slashes
  if (trimmed.includes('//')) {
    return error('Branch name cannot contain consecutive slashes.');
  }

  return ok();
};
