# Roadmap

This document outlines functionality that is planned for future releases. Please note that these features are subject to change based on user feedback and development priorities.

## v1.1 - Agent Assisted Setup

The focus of this release is to simplify the initial setup process for users by introducing an interactive setup command. Additionally, DX will be improved by storing configuration in a dedicated directory and tracking the number of iterations run.

- Add `setup` subcommand that can be used to help generate a bootstrap script and a test script projects
- Store configuration in a `.coverage-ratchet/` directory to avoid needing to pass in the same parameters repeatedly
  - In addition to assisting with generating the bootstrap and test scripts, the setup command will be used to collect configuration information and persistent in the `.coverage-ratchet/` directory
- It will be recommended that the `.coverage-ratchet/` directory be checked into version control to persist configuration across runs
- Keep track of the number of iterations that have been run
  - if the `run` command is executed multiple times, then the system will be able to remember how many iterations have been run in total

Also during this release, we'll add some robust automated end-to-end and integration tests that will help ensure that the system works as expected. 
- The end-to-end tests will simulate real scenarios against a sample project that will be copied into a temporary directory, and the CLI will be exercised programmatically to verify that the expected behavior occurs. 
- Integration tests will be added to verify that the individual components of the system work together correctly.
- Both category of tests will be designed for performance to minimize the impact on overall test suite runtime.

## v1.2 - Performance/Cost Improvements

This release will focus on improving the performance of the system by optimizing test generation and keeping track of token usage.

- Optimize test generation to reduce the number of tokens used
  - Implement strategies to minimize token consumption during test generation
- Keep track of token usage per run
  - Provide users with insights into their token usage for better cost management
