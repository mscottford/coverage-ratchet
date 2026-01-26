export type ValidationResult =
  | { valid: true }
  | { valid: false; errorMessage: string };

export const ok = (): ValidationResult => ({ valid: true });

export const error = (message: string): ValidationResult => ({
  valid: false,
  errorMessage: message,
});

/**
 * Adapts a ValidationResult-returning function to the format expected by @clack/prompts.
 * @clack/prompts expects validators to return `string | Error | undefined`.
 */
export const toClackValidator = <T>(
  validator: (value: T) => ValidationResult
): ((value: T) => string | undefined) => {
  return (value: T) => {
    const result = validator(value);
    if (!result.valid) {
      return result.errorMessage;
    }
    return undefined;
  };
};
