export const validateCoverageThreshold = (
  value: string | undefined
): string | undefined => {
  if (!value || value.trim() === '') {
    return 'Please enter a value.';
  }

  // Allow trailing % symbol
  const trimmed = value.trim().replace(/%$/, '');
  const num = Number(trimmed);

  if (Number.isNaN(num)) {
    return 'Please enter a valid number.';
  }

  if (num < 0 || num > 100) {
    return 'Coverage threshold must be between 0 and 100.';
  }

  return undefined;
};
