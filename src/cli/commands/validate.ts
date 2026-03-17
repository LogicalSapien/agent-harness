/**
 * `agent-harness validate` command — schema-check scenario files without running them.
 */
import { glob } from 'node:fs/promises';
import { resolve } from 'node:path';
import chalk from 'chalk';
import type { Command } from 'commander';
import { loadScenarioFile } from '../../core/loader.js';
import { HarnessError } from '../../utils/errors.js';
import { ExitCode } from '../../utils/exit-codes.js';

export function registerValidateCommand(program: Command): void {
  program
    .command('validate [pattern]')
    .description('Validate scenario files without running them')
    .action(async (pattern: string | undefined) => {
      const searchPattern = pattern ?? '**/*.scenario.{yaml,yml,json}';
      const files: string[] = [];

      for await (const file of glob(searchPattern, { cwd: process.cwd() })) {
        files.push(resolve(process.cwd(), file));
      }

      if (files.length === 0) {
        process.stdout.write(chalk.yellow(`No scenario files found matching: ${searchPattern}\n`));
        process.exit(ExitCode.SUCCESS);
      }

      let hasErrors = false;
      for (const file of files) {
        try {
          loadScenarioFile(file);
          process.stdout.write(chalk.green(`✓ ${file}\n`));
        } catch (err) {
          hasErrors = true;
          const msg = err instanceof HarnessError ? err.message : String(err);
          process.stdout.write(chalk.red(`✗ ${file}\n  ${msg}\n`));
        }
      }

      process.exit(hasErrors ? ExitCode.CONFIG_ERROR : ExitCode.SUCCESS);
    });
}
