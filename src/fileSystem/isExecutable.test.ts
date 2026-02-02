import type fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isExecutable } from './isExecutable';

const createMockStats = (mode: number): fs.Stats =>
  ({
    mode,
  }) as fs.Stats;

describe('isExecutable', () => {
  it('should return true when user execute bit is set', () => {
    const stats = createMockStats(0o100);
    expect(isExecutable(stats)).toBe(true);
  });

  it('should return true when group execute bit is set', () => {
    const stats = createMockStats(0o010);
    expect(isExecutable(stats)).toBe(true);
  });

  it('should return true when other execute bit is set', () => {
    const stats = createMockStats(0o001);
    expect(isExecutable(stats)).toBe(true);
  });

  it('should return true when multiple execute bits are set', () => {
    const stats = createMockStats(0o755); // rwxr-xr-x
    expect(isExecutable(stats)).toBe(true);
  });

  it('should return false when no execute bits are set', () => {
    const stats = createMockStats(0o644); // rw-r--r--
    expect(isExecutable(stats)).toBe(false);
  });

  it('should return false for mode 0', () => {
    const stats = createMockStats(0o000);
    expect(isExecutable(stats)).toBe(false);
  });
});
