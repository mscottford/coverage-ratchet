import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkClaudeSetup } from './checkClaudeSetup';

vi.mock('~/claude/invokeClaude', () => ({
  invokeClaude: vi.fn(),
}));

import { invokeClaude } from '~/claude/invokeClaude';

describe('checkClaudeSetup', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('should return success when Claude can execute prompts', async () => {
    vi.mocked(invokeClaude).mockResolvedValue({
      success: true,
      output: '4',
    });

    const result = await checkClaudeSetup('/test/project');

    expect(result.success).toBe(true);
    expect(invokeClaude).toHaveBeenCalledWith({
      prompt: 'What is 2+2? Reply with just the number.',
      workingDirectory: '/test/project',
      allowedTools: [],
      timeoutMs: 30000,
    });
  });

  it('should return failure when Claude invocation fails', async () => {
    vi.mocked(invokeClaude).mockResolvedValue({
      success: false,
      errorMessage: 'Authentication required',
    });

    const result = await checkClaudeSetup('/test/project');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Authentication required');
    }
  });

  it('should return failure when invokeClaude throws an error', async () => {
    vi.mocked(invokeClaude).mockRejectedValue(new Error('Network error'));

    const result = await checkClaudeSetup('/test/project');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('Network error');
    }
  });

  it('should pass the correct working directory', async () => {
    vi.mocked(invokeClaude).mockResolvedValue({
      success: true,
      output: '4',
    });

    await checkClaudeSetup('/custom/path');

    expect(invokeClaude).toHaveBeenCalledWith(
      expect.objectContaining({
        workingDirectory: '/custom/path',
      })
    );
  });
});
