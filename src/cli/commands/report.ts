/**
 * `agent-harness report` command — pretty-print a saved RunReport JSON file.
 */
import { readFileSync } from 'node:fs';
import type { Command } from 'commander';
import type { RunReport } from '../../types/report.js';
import { formatReport as prettyFormat } from '../formatters/pretty.js';
import { formatReport as tapFormat } from '../formatters/tap.js';
import { HarnessError } from '../../utils/errors.js';
import { ExitCode } from '../../utils/exit-codes.js';

export function registerReportCommand(program: Command): void {
  program
    .command('report <file>')
    .description('Pretty-print a saved RunReport JSON file')
    .option('--format <fmt>', 'Output format: pretty | tap', 'pretty')
    .option('--failed-only', 'Only show failed scenarios', false)
    .action((file: string, opts: { format: string; failedOnly: boolean }) => {
      let raw: string;
      try {
        raw = readFileSync(file, 'utf-8');
      } catch (err) {
        throw new HarnessError(`Could not read report file: ${file}`, 'CONFIG_LOAD_ERROR', err);
      }

      const report = JSON.parse(raw) as RunReport;

      if (opts.failedOnly) {
        report.scenarios = report.scenarios.filter((s) => !s.passed);
      }

      if (opts.format === 'tap') {
        tapFormat(report);
      } else {
        prettyFormat(report, true);
      }

      process.exit(report.passed ? ExitCode.SUCCESS : ExitCode.SCENARIOS_FAILED);
    });
}
