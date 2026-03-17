#!/usr/bin/env node
/**
 * CLI entry point — parses argv and dispatches to commands.
 */
import { Command } from 'commander';
import { registerRunCommand } from './commands/run.js';
import { registerValidateCommand } from './commands/validate.js';
import { registerReportCommand } from './commands/report.js';
import { HarnessError } from '../utils/errors.js';
import { ExitCode } from '../utils/exit-codes.js';

const program = new Command();

program
  .name('agent-harness')
  .description('A CI-native test harness for AI agents')
  .version('1.0.0');

registerRunCommand(program);
registerValidateCommand(program);
registerReportCommand(program);

program.parseAsync(process.argv).catch((err: unknown) => {
  if (err instanceof HarnessError) {
    process.stderr.write(`Error [${err.code}]: ${err.message}\n`);
    process.exit(err.exitCode);
  }
  process.stderr.write(`Unexpected error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(ExitCode.ADAPTER_ERROR);
});
