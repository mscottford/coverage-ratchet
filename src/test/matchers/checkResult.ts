import { expect } from 'vitest';

/**
 * Generic result type for preflight checks that return { success: boolean, errorMessage?: string }
 */
type CheckResult = { success: true } | { success: false; errorMessage: string };

/**
 * Result type for CLI checks that include version info on success
 */
type CliCheckResult =
  | { success: true; version: string }
  | { success: false; errorMessage: string };

interface CheckResultMatchers<R = unknown> {
  toBeSuccess(): R;
  toBeSuccessWithVersion(expectedVersion: string): R;
  toBeSuccessWithVersionContaining(expectedSubstring: string): R;
  toBeFailure(expectedMessage: string): R;
  toBeFailureContaining(expectedSubstring: string): R;
}

declare module 'vitest' {
  // biome-ignore lint/suspicious/noExplicitAny: Required for matcher extension
  interface Assertion<T = any> extends CheckResultMatchers<T> {}
  interface AsymmetricMatchersContaining extends CheckResultMatchers {}
}

expect.extend({
  toBeSuccess(received: CheckResult) {
    const pass = received.success === true;

    if (pass) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} not to be successful`,
        pass,
      };
    }

    return {
      message: () =>
        `expected ${JSON.stringify(received)} to be successful, but got error: "${(received as { success: false; errorMessage: string }).errorMessage}"`,
      pass,
    };
  },

  toBeSuccessWithVersion(received: CliCheckResult, expectedVersion: string) {
    if (!received.success) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} to be successful with version "${expectedVersion}", but it failed with error: "${received.errorMessage}"`,
        pass: false,
      };
    }

    const pass = received.version === expectedVersion;

    if (pass) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} not to have version "${expectedVersion}"`,
        pass,
      };
    }

    return {
      message: () =>
        `expected version "${expectedVersion}", but got "${received.version}"`,
      pass,
    };
  },

  toBeSuccessWithVersionContaining(
    received: CliCheckResult,
    expectedSubstring: string
  ) {
    if (!received.success) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} to be successful with version containing "${expectedSubstring}", but it failed with error: "${received.errorMessage}"`,
        pass: false,
      };
    }

    const pass = received.version.includes(expectedSubstring);

    if (pass) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} not to have version containing "${expectedSubstring}"`,
        pass,
      };
    }

    return {
      message: () =>
        `expected version to contain "${expectedSubstring}", but got "${received.version}"`,
      pass,
    };
  },

  toBeFailure(received: CheckResult, expectedMessage: string) {
    if (received.success) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} to be a failure with message "${expectedMessage}", but it was successful`,
        pass: false,
      };
    }

    const pass = received.errorMessage === expectedMessage;

    if (pass) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} not to have error message "${expectedMessage}"`,
        pass,
      };
    }

    return {
      message: () =>
        `expected error message "${expectedMessage}", but got "${received.errorMessage}"`,
      pass,
    };
  },

  toBeFailureContaining(received: CheckResult, expectedSubstring: string) {
    if (received.success) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} to be a failure containing "${expectedSubstring}", but it was successful`,
        pass: false,
      };
    }

    const pass = received.errorMessage.includes(expectedSubstring);

    if (pass) {
      return {
        message: () =>
          `expected ${JSON.stringify(received)} not to contain "${expectedSubstring}" in error message`,
        pass,
      };
    }

    return {
      message: () =>
        `expected error message to contain "${expectedSubstring}", but got "${received.errorMessage}"`,
      pass,
    };
  },
});
