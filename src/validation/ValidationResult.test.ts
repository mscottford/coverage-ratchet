import { describe, expect, it } from 'vitest';
import { error, ok, toClackValidator } from './ValidationResult.js';

describe('validationResult', () => {
  describe('ok', () => {
    it('should return a valid result', () => {
      const result = ok();

      expect(result.valid).toBe(true);
    });
  });

  describe('error', () => {
    it('should return an invalid result with the provided message', () => {
      const result = error('Something went wrong');

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errorMessage).toBe('Something went wrong');
      }
    });

    it('should handle empty error messages', () => {
      const result = error('');

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errorMessage).toBe('');
      }
    });
  });

  describe('toClackValidator', () => {
    it('should return undefined when validation passes', () => {
      const validator = (value: string) =>
        value.length > 0 ? ok() : error('Value is empty');

      const clackValidator = toClackValidator(validator);
      const result = clackValidator('valid input');

      expect(result).toBeUndefined();
    });

    it('should return error message when validation fails', () => {
      const validator = (value: string) =>
        value.length > 0 ? ok() : error('Value is empty');

      const clackValidator = toClackValidator(validator);
      const result = clackValidator('');

      expect(result).toBe('Value is empty');
    });

    it('should work with numeric validators', () => {
      const validator = (value: number) =>
        value >= 0 ? ok() : error('Value must be non-negative');

      const clackValidator = toClackValidator(validator);

      expect(clackValidator(5)).toBeUndefined();
      expect(clackValidator(-1)).toBe('Value must be non-negative');
    });

    it('should work with object validators', () => {
      const validator = (value: { name: string }) =>
        value.name ? ok() : error('Name is required');

      const clackValidator = toClackValidator(validator);

      expect(clackValidator({ name: 'test' })).toBeUndefined();
      expect(clackValidator({ name: '' })).toBe('Name is required');
    });
  });
});
