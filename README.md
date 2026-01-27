# Coverage Ratchet

A tool to help you incrementally increase your project's code coverage using Claude Code.

## Command Line Interface (CLI)

### `run` command

Runs a code coverage improvement loop until a specified coverage threshold is met. Options can be provided via command line arguments or through interactive prompts. Options are validated before execution.

#### Options

- `--[no-]interactive`: Run in interactive mode (default: true).
- `--coverage-threshold <percentage>`: Set a minimum coverage percentage that must be met. Required if `--no-interactive` is set.
- `--project <path>`: The path to the project you want to analyze. Required if `--no-interactive` is set.
- `--test-script <path>`: The path to a custom test script to run for coverage analysis. Required if `--no-interactive` is set. The test script should generate no output to STDOUT. It should return a zero exit code on test run success and a non-zero exit code on failure. It should ensure that coverage data is generated and available at the location specified by `--coverage-report`.
- `--bootstrap-script <path>`: The path to a custom bootstrap script to set up the project environment before running tests (default: 'coverage-ratchet-bootstrap.sh'). This may be needed because the tool will be running an `git clean -fxd` command in the project directory, which will remove any untracked files. If provided, this creates an opportunity for you to restore any necessary files or dependencies.
- `--coverage-report <path>`: The path were the coverage report that will be analyzed is located. Required if `--no-interactive` is set.
- `--testing-guidelines <path>`: The path to a Markdown file containing testing guidelines to follow when generating tests.
- `--testfile-pattern <pattern>`: A glob pattern to identify test files in the project. Required if `--no-interactive` is set. Take care to prevent shell expansion by wrapping the pattern in single quotes.
- `--[no-]worktree`: Whether to use a Git worktree for analysis (default: true).
- `--branch-name <name>`: The name of the branch to create for coverage improvements (default: 'coverage-ratchet').
- `--[no-]continue`: Whether to continue from a previous run if the branch or worktree already exists (default: true).
- `--failure-threshold <number>`: The number of consecutive failed attempts to improve coverage before the tool gives up (default: 5).
- `--create-pull-request` : Whether to create a pull request with the coverage improvements after completion (default: true).

### How it works

#### Step 0: Collecting Inputs

If the tool is run in interactive mode, it will prompt the user for the following inputs:

- Project Path
- Test Script Path
- Bootstrap Script Path (optional, defaults to not being provided)
- Coverage Report Path
- Coverage Threshold
- Testing Guidelines Path (optional)
- Test file Pattern
- Use a worktree? (defaults to yes)
- Branch name (defaults to 'coverage-ratchet')
- Failure Threshold (defaults to 5)
- Whether a pull request should be created after completion (defaults to yes)

Each input will be validated to ensure correctness. For example, paths will be checked for existence, and the coverage threshold will be validated to be a number between 0 and 100.

#### Step 1: Preflight Checks

The tool performs preflight checks to ensure that:

- `claude` is accessible via the path and is able to process requests.
- The project path is a Git repository and:
  - the working directory is clean
  - if continue is not set, then
    - if a worktree is being used, then the specified branch name does not already exist as a worktree
    - if a worktree is not being used, then the specified branch name does not already exist
  - if continue is set, then
    - if a worktree is being used, then the specified branch name exists as a worktree
    - if a worktree is not being used, then the specified branch name exists
- The provided bootstrap script runs without errors.
- The provided test script runs without errors and generates coverage data at the specified location.
- The coverage report is in a supported format.
- The coverage threshold is not already met.
- If a PR is going to be created, then
  - the `gh` CLI needs to be accessible via the path
  - the user must be authenticated with `gh`

#### Step 2: Setting Up the Environment

The tool sets up the environment for analysis by:

- If continue is set,
  - and a worktree is being used, then switching to the worktree directory
  - and a worktree is not being used, then checking out the specified branch
- If continue is not set,
  - and a worktree is being used, then creating a new Git worktree, with the specified branch name, using the current branch as a base
  - and a worktree is not being used, then creating and checking out a new branch using the current branch as a base
- Runs the bootstrap script

#### Step 3: Improvement Loop

The tool enters an improvement loop that continues until the coverage threshold is met. In each iteration:

1. Check current coverage against the threshold, if threshold is met, then exit loop
2. Prompt `claude` to improve code coverage
   1. Provide the base instructions
   2. Provide the testing guidelines provided by the user (if any)
   3. Provide the current coverage report
   4. Configure a hook to ensure only test files are created or modified
3. Run the provided test script
4. If the test script fails, then
   1. perform a `git clean -fxd` to revert changes
   2. Run the bootstrap script
   3. Run the test script (exit if it fails, which is unexpected, because of the revert)
5. If the test script succeeds, then
   1. prompt `claude` to create a commit message summarizing the changes made
   2. Create a commit with the changes and the generated commit message

#### Step 4: Finalization

After exiting the improvement loop, the tool finalizes the process by:

- If a pull request has been requested,
  - pushing the branch to the remote repository
  - prompt `claude` to generate a pull request description
  - creating a pull request using the `gh` CLI with a summary of the changes made
- Outputting a summary of the coverage improvements made during the run
