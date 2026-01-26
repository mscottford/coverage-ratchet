import { expect } from 'vitest';
import type { ValidationResult } from '../../validation/ValidationResult.js';

interface CustomMatchers<R = unknown> {
  toBeValid(): R;
  toBeError(expectedMessage: string): R;
}

declare module 'vitest' {
  // biome-ignore lint/suspicious/noExplicitAny: Required for matcher extension
  interface Assertion<T = any> extends CustomMatchers<T> {}
  interface AsymmetricMatchersContaining extends CustomMatchers {}
}

expect.extend({
  toBeValid(received: ValidationResult) {
    const pass = received.valid === true;

    if (pass) {
      return {
        message: () => `expected ${JSON.stringify(received)} not to be valid`,
        pass: true,
      };
    }

    return {
      message: () =>
        `expected ${JSON.stringify(received)} to be valid, but got error: "${(received as { valid: false; errorMessage: string }).errorMessage}"`,
      pass: false,
    };
  },

  toBeError(received: ValidationResult, expectedMessage: string) {
    const isError = received.valid === false;

    if (!isError) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} to be an error with message "${expectedMessage}", but it was valid`,
        pass: false,
      };
    }

    const actualMessage = received.errorMessage;
    const pass = actualMessage === expectedMessage;

    if (pass) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} not to have error message "${expectedMessage}"`,
        pass: true,
      };
    }

    return {
      message: () =>
        `expected error message "${expectedMessage}", but got "${actualMessage}"`,
      pass: false,
    };
  },
});
