import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { runProcess } from '~/process/runProcess';
import { checkCoverageRatchetCli } from './checkCoverageRatchetCli';

vi.mock('~/process/runProcess');

describe('checkCoverageRatchetCli', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns success when coverage-ratchet is available', async () => {
    (runProcess as Mock).mockResolvedValue({
      exitCode: 0,
      stdout: '1.0.0',
      stderr: '',
    });

    const result = await checkCoverageRatchetCli();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.version).toBe('1.0.0');
    }
  });

  it('returns error when coverage-ratchet is not in PATH (exit 127)', async () => {
    (runProcess as Mock).mockResolvedValue({
      exitCode: 127,
      stdout: '',
      stderr: 'command not found: coverage-ratchet',
    });

    const result = await checkCoverageRatchetCli();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain(
        'coverage-ratchet CLI is not in PATH'
      );
    }
  });

  it('returns error when coverage-ratchet fails with other exit code', async () => {
    (runProcess as Mock).mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'some error',
    });

    const result = await checkCoverageRatchetCli();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('exit code 1');
    }
  });

  it('returns error when runProcess throws', async () => {
    (runProcess as Mock).mockRejectedValue(new Error('spawn error'));

    const result = await checkCoverageRatchetCli();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('spawn error');
    }
  });

  it('calls coverage-ratchet with --version flag', async () => {
    (runProcess as Mock).mockResolvedValue({
      exitCode: 0,
      stdout: '1.0.0',
      stderr: '',
    });

    await checkCoverageRatchetCli();

    expect(runProcess).toHaveBeenCalledWith({
      command: 'coverage-ratchet',
      args: ['--version'],
    });
  });
});
