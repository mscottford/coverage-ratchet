import { error, ok, type ValidationResult } from './ValidationResult';

interface BranchNameRule {
  check: (name: string) => boolean;
  message: string;
}

/**
 * Git branch name validation rules.
 * See: https://git-scm.com/docs/git-check-ref-format
 */
const branchNameRules: BranchNameRule[] = [
  {
    check: (n) => n.startsWith('.'),
    message: 'Branch name cannot start with a dot.',
  },
  {
    check: (n) => n.endsWith('.'),
    message: 'Branch name cannot end with a dot.',
  },
  {
    check: (n) => n.startsWith('-'),
    message: 'Branch name cannot start with a hyphen.',
  },
  {
    check: (n) => n.includes('..'),
    message: 'Branch name cannot contain consecutive dots (..).',
  },
  {
    check: (n) => n.includes(' '),
    message: 'Branch name cannot contain spaces.',
  },
  {
    check: (n) => n.includes('~'),
    message: 'Branch name contains invalid character: ~',
  },
  {
    check: (n) => n.includes('^'),
    message: 'Branch name contains invalid character: ^',
  },
  {
    check: (n) => n.includes(':'),
    message: 'Branch name contains invalid character: :',
  },
  {
    check: (n) => n.includes('?'),
    message: 'Branch name contains invalid character: ?',
  },
  {
    check: (n) => n.includes('*'),
    message: 'Branch name contains invalid character: *',
  },
  {
    check: (n) => n.includes('['),
    message: 'Branch name contains invalid character: [',
  },
  {
    check: (n) => n.includes('\\'),
    message: 'Branch name contains invalid character: \\',
  },
  {
    check: (n) => n.endsWith('.lock'),
    message: 'Branch name cannot end with .lock.',
  },
  {
    check: (n) => n.includes('@{'),
    message: 'Branch name cannot contain the sequence @{.',
  },
  { check: (n) => n === '@', message: 'Branch name cannot be just @.' },
  {
    check: (n) => n.endsWith('/'),
    message: 'Branch name cannot end with a slash.',
  },
  {
    check: (n) => n.includes('//'),
    message: 'Branch name cannot contain consecutive slashes.',
  },
];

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

  for (const rule of branchNameRules) {
    if (rule.check(trimmed)) {
      return error(rule.message);
    }
  }

  return ok();
};
