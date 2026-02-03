#!/usr/bin/env node
import { log } from '@clack/prompts';
import { handleCli } from '~/cli';

/**
 * Track if we're shutting down to prevent multiple cleanup attempts.
 *
 * Note on thread safety: In JavaScript's single-threaded event loop, this flag
 * is safe without explicit locking because signal handlers (SIGINT/SIGTERM)
 * execute synchronously within a single event loop tick. The check-and-set
 * in handleShutdown cannot be interleaved by another async operation.
 */
let isShuttingDown = false;

/**
 * Handle graceful shutdown on SIGINT/SIGTERM
 */
const handleShutdown = (signal: string) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  log.warn(`\nReceived ${signal}. Shutting down gracefully...`);
  process.exit(130); // Standard exit code for SIGINT
};

// Register signal handlers
process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

/**
 * Main entry point for coverage-ratchet CLI
 */
const main = async (): Promise<void> => {
  await handleCli(process.argv.slice(2));
};

// Run main and handle any uncaught errors
main().catch((error: unknown) => {
  const errorMessage =
    error instanceof Error ? error.message : 'An unexpected error occurred';
  log.error(errorMessage);
  process.exit(1);
});
