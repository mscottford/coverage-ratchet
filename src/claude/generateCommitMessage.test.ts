import { describe, expect, it } from 'vitest';
import { generateCommitMessage } from './generateCommitMessage.js';

describe.concurrent('generateCommitMessage', () => {
  it('should include coverage improvement in message', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 75,
      filesChanged: ['src/utils.test.ts'],
    });

    expect(message).toContain('70%');
    expect(message).toContain('75%');
  });

  it('should list files changed', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 75,
      filesChanged: ['src/utils.test.ts', 'src/helpers.test.ts'],
    });

    expect(message).toContain('utils.test.ts');
    expect(message).toContain('helpers.test.ts');
  });

  it('should indicate coverage increase', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 75,
      filesChanged: ['src/utils.test.ts'],
    });

    expect(message.toLowerCase()).toContain('increase');
  });

  it('should handle single file change', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 72,
      filesChanged: ['src/utils.test.ts'],
    });

    expect(message).toContain('utils.test.ts');
    expect(message).not.toContain('files');
  });

  it('should handle multiple file changes', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 80,
      filesChanged: ['a.test.ts', 'b.test.ts', 'c.test.ts'],
    });

    expect(message).toContain('3');
  });

  it('should calculate improvement percentage', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 75,
      filesChanged: ['test.ts'],
    });

    expect(message).toContain('5');
  });

  it('should handle no coverage change gracefully', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 70,
      filesChanged: ['test.ts'],
    });

    expect(message).toBeDefined();
    expect(message.length).toBeGreaterThan(0);
  });

  it('should format as valid git commit message', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 75,
      filesChanged: ['test.ts'],
    });

    // First line should be under 72 characters (conventional)
    const firstLine = message.split('\n')[0];
    expect(firstLine.length).toBeLessThanOrEqual(72);
  });

  it('should have a subject line and body', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 75,
      filesChanged: ['test.ts'],
    });

    const lines = message.split('\n');
    // Should have subject, blank line, then body
    expect(lines.length).toBeGreaterThan(2);
    expect(lines[1]).toBe('');
  });
});
