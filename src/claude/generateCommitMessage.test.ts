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

  it('should truncate long subject lines', () => {
    // Create a scenario where the default subject would exceed 72 chars
    // "Add tests to increase coverage from X% to Y%" is the format
    // With long decimal numbers, it exceeds 72 characters
    // "Add tests to increase coverage from 12.3456789012345% to 98.7654321098765%" = 74 chars
    const message = generateCommitMessage({
      previousCoverage: 12.3456789012345,
      currentCoverage: 98.7654321098765,
      filesChanged: ['test.ts'],
    });

    const firstLine = message.split('\n')[0];
    expect(firstLine.length).toBeLessThanOrEqual(72);
    // When truncated, it should use the shorter format with just the improvement
    expect(firstLine).toContain('increase coverage by');
  });

  it('should show negative coverage change in body when coverage decreases', () => {
    const message = generateCommitMessage({
      previousCoverage: 75,
      currentCoverage: 70,
      filesChanged: ['test.ts'],
    });

    // Check the body contains the negative change message
    expect(message).toContain('Coverage change:');
    expect(message).toContain('-5');
  });

  it('should show coverage maintained message when coverage is unchanged', () => {
    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 70,
      filesChanged: ['test.ts'],
    });

    expect(message).toContain('maintained');
    expect(message).toContain('current level');
  });

  it('should truncate file list when more than 10 files changed', () => {
    const manyFiles = Array.from(
      { length: 15 },
      (_, i) => `src/file${i}.test.ts`
    );

    const message = generateCommitMessage({
      previousCoverage: 70,
      currentCoverage: 80,
      filesChanged: manyFiles,
    });

    // Should show "... and X more" message
    expect(message).toContain('... and 5 more');
    // Should include the file count
    expect(message).toContain('15 test files');
  });

  it('should handle more than 10 files in the list', () => {
    const files = Array.from(
      { length: 12 },
      (_, i) => `src/module${i}.test.ts`
    );

    const message = generateCommitMessage({
      previousCoverage: 50,
      currentCoverage: 60,
      filesChanged: files,
    });

    // Should show first 10 files
    expect(message).toContain('module0.test.ts');
    expect(message).toContain('module9.test.ts');
    // Should indicate there are more
    expect(message).toContain('... and 2 more');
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
