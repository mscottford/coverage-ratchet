#!/usr/bin/env node
import { intro, log, taskLog } from '@clack/prompts';
import { outdent } from 'outdent';
import { parseCliOptions } from '~/cli/parseCliOptions';
import { collectInputs } from '~/inputs';
import { runProcess } from '~/process/runProcess';

const cliOptions = parseCliOptions(process.argv.slice(2));

intro('Welcome to Coverage Ratchet!');
log.message(
  "Let's upgrade your project's test coverage with some help from Claude Code."
);

log.step(
  `Before we start, let's make sure that claude-code is available in your PATH.`
);

const claudeCheck = taskLog({
  title: 'Looking for `claude`',
  limit: 5,
});
const claudeProcessName = 'claude';
const claudeProcessArgs = ['--version'];
const claudeCheckCommand = `${claudeProcessName} ${claudeProcessArgs.join(' ')}`;
claudeCheck.message(claudeCheckCommand);
const result = await runProcess({
  command: claudeProcessName,
  args: claudeProcessArgs,
  onStdoutLine: (line) => claudeCheck.message(line),
  onStderrLine: (line) => claudeCheck.message(line),
});
if (result.exitCode === 0) {
  log.success('Claude Code is available in your PATH.');
} else {
  log.error(outdent`
    There was an error running the \`claude\` command. Please make sure that
    Claude Code is installed and available in your PATH.
  `);
}

log.step("Now let's gather some information about your project.");

const projectOptions = await collectInputs(cliOptions);

log.message(JSON.stringify(projectOptions, null, 2));
