import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gitClean, gitCommit, gitGetChangedFiles } from './operations';

const mockRunProcess = vi.fn();

vi.mock('~/process/runProcess', () => ({
  runProcess: (options: unknown) => mockRunProcess(options),
}));

describe('gitClean', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should run git clean with correct flags including -x to remove ignored files', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const result = await gitClean('/path/to/repo');

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['clean', '-fxd'],
        cwd: '/path/to/repo',
      })
    );
  });

  it('should also reset tracked files', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    await gitClean('/path/to/repo');

    // Should call both clean and checkout
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['checkout', '.'],
      })
    );
  });

  it('should return error when git clean fails', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'error',
    });

    const result = await gitClean('/path/to/repo');

    expect(result.success).toBe(false);
  });

  it('should return error when git checkout fails after clean succeeds', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git clean succeeds
      .mockResolvedValueOnce({
        exitCode: 1,
        stdout: '',
        stderr: 'error: pathspec did not match any file',
      }); // git checkout fails

    const result = await gitClean('/path/to/repo');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('pathspec');
    }
  });

  it('should use default error message when git checkout fails without stderr', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git clean succeeds
      .mockResolvedValueOnce({ exitCode: 1, stdout: '', stderr: '' }); // git checkout fails without stderr

    const result = await gitClean('/path/to/repo');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toBe('git checkout failed');
    }
  });

  it('should use default error message when git clean fails without stderr', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: '',
    });

    const result = await gitClean('/path/to/repo');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toBe('git clean failed');
    }
  });
});

describe('gitCommit', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should stage all changes and commit', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git add
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git commit
      .mockResolvedValueOnce({ exitCode: 0, stdout: 'abc123\n', stderr: '' }); // git rev-parse

    const result = await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.commitHash).toBe('abc123');
    }
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['add', '-A'],
      })
    );
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: ['commit', '--no-gpg-sign', '-m', 'Add tests'],
      })
    );
  });

  it('should return error when staging fails', async () => {
    mockRunProcess.mockResolvedValueOnce({
      exitCode: 1,
      stdout: '',
      stderr: 'error staging',
    });

    const result = await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
    });

    expect(result.success).toBe(false);
  });

  it('should return error when commit fails', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git add
      .mockResolvedValueOnce({
        exitCode: 1,
        stdout: '',
        stderr: 'nothing to commit',
      });

    const result = await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toContain('nothing to commit');
    }
  });

  it('should include author info when provided', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git add
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git commit
      .mockResolvedValueOnce({ exitCode: 0, stdout: 'xyz789\n', stderr: '' }); // git rev-parse

    const result = await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
      authorName: 'Coverage Bot',
      authorEmail: 'bot@example.com',
    });

    expect(result.success).toBe(true);
    expect(mockRunProcess).toHaveBeenCalledWith(
      expect.objectContaining({
        command: 'git',
        args: [
          'commit',
          '--no-gpg-sign',
          '--author',
          'Coverage Bot <bot@example.com>',
          '-m',
          'Add tests',
        ],
      })
    );
  });

  it('should set committer environment variables to match author', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git add
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git commit
      .mockResolvedValueOnce({ exitCode: 0, stdout: 'xyz789\n', stderr: '' }); // git rev-parse

    await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
      authorName: 'Coverage Bot',
      authorEmail: 'bot@example.com',
    });

    // Verify that the commit call includes committer env vars
    const commitCall = mockRunProcess.mock.calls[1][0];
    expect(commitCall.env).toMatchObject({
      GIT_COMMITTER_NAME: 'Coverage Bot',
      GIT_COMMITTER_EMAIL: 'bot@example.com',
    });
  });

  it('should use default error message when git add fails without stderr', async () => {
    mockRunProcess.mockResolvedValueOnce({
      exitCode: 1,
      stdout: '',
      stderr: '',
    });

    const result = await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toBe('git add failed');
    }
  });

  it('should use default error message when git commit fails without stderr', async () => {
    mockRunProcess
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' }) // git add
      .mockResolvedValueOnce({ exitCode: 1, stdout: '', stderr: '' }); // git commit without stderr

    const result = await gitCommit({
      repoPath: '/path/to/repo',
      message: 'Add tests',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorMessage).toBe('git commit failed');
    }
  });
});

describe('gitGetChangedFiles', () => {
  beforeEach(() => {
    mockRunProcess.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return list of changed files', async () => {
    // git status --porcelain format: XY (2 chars) followed by space, then filename
    const porcelainOutput = [' M src/a.ts', ' M src/b.ts', ''].join('\n');
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: porcelainOutput,
      stderr: '',
    });

    const files = await gitGetChangedFiles('/path/to/repo');

    expect(files).toEqual(['src/a.ts', 'src/b.ts']);
  });

  it('should filter by pattern when provided', async () => {
    const porcelainOutput = [
      ' M src/a.ts',
      ' M src/a.test.ts',
      ' M src/b.ts',
      ' M src/b.test.ts',
      '',
    ].join('\n');
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: porcelainOutput,
      stderr: '',
    });

    const files = await gitGetChangedFiles('/path/to/repo', '*.test.ts');

    expect(files).toEqual(['src/a.test.ts', 'src/b.test.ts']);
  });

  it('should return empty array when no changes', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 0,
      stdout: '',
      stderr: '',
    });

    const files = await gitGetChangedFiles('/path/to/repo');

    expect(files).toEqual([]);
  });

  it('should return empty array on error', async () => {
    mockRunProcess.mockResolvedValue({
      exitCode: 1,
      stdout: '',
      stderr: 'error',
    });

    const files = await gitGetChangedFiles('/path/to/repo');

    expect(files).toEqual([]);
  });
});
