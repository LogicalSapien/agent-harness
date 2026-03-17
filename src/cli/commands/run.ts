/**
 * `agent-harness run` command.
 */
import { writeFileSync } from 'node:fs';
import { glob } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Command } from 'commander';
import { loadScenarioFiles } from '../../core/loader.js';
import { runScenarios } from '../../core/runner.js';
import { formatReport as prettyFormat } from '../formatters/pretty.js';
import { formatReport as jsonFormat } from '../formatters/json.js';
import { formatReport as tapFormat } from '../formatters/tap.js';
import { HarnessError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { ExitCode } from '../../utils/exit-codes.js';

export interface RunOptions {
  reporter: 'pretty' | 'json' | 'tap';
  output?: string;
  concurrency: number;
  tag?: string[];
  id?: string;
  debug: boolean;
  quiet: boolean;
  failFast: boolean;
  runs?: number;
}

export async function runCommand(pattern: string | undefined, options: RunOptions): Promise<void> {
  if (options.debug) logger.setLevel('debug');
  if (options.quiet) logger.setLevel('silent');

  const searchPattern = pattern ?? '**/*.scenario.{yaml,yml,json}';

  // Collect matching files
  const files: string[] = [];
  try {
    for await (const file of glob(searchPattern, { cwd: process.cwd() })) {
      files.push(resolve(process.cwd(), file));
    }
  } catch (err) {
    throw new HarnessError(`Failed to glob pattern "${searchPattern}": ${String(err)}`, 'CONFIG_LOAD_ERROR');
  }

  if (files.length === 0) {
    logger.warn(`No scenario files found matching: ${searchPattern}`);
    process.exit(ExitCode.SUCCESS);
  }

  logger.debug(`Found ${files.length} scenario file(s)`);

  // Load and optionally filter
  let scenarios = loadScenarioFiles(files);

  if (options.id) {
    scenarios = scenarios.filter((s) => s.id === options.id);
    if (scenarios.length === 0) {
      throw new HarnessError(`No scenario found with id "${options.id}"`, 'CONFIG_LOAD_ERROR');
    }
  }

  if (options.tag && options.tag.length > 0) {
    scenarios = scenarios.filter((s) =>
      options.tag!.some((t) => s.tags?.includes(t)),
    );
    if (scenarios.length === 0) {
      throw new HarnessError(`No scenarios found with tag(s): ${options.tag.join(', ')}`, 'CONFIG_LOAD_ERROR');
    }
  }

  if (options.runs) {
    scenarios = scenarios.map((s) => ({
      ...s,
      scoring: { ...(s.scoring ?? {}), runs: options.runs as number },
    }));
  }

  const report = await runScenarios(scenarios, {
    concurrency: options.concurrency,
  });

  // Output
  if (options.reporter === 'json') {
    jsonFormat(report);
  } else if (options.reporter === 'tap') {
    tapFormat(report);
  } else {
    prettyFormat(report, options.debug);
  }

  if (options.output) {
    writeFileSync(options.output, JSON.stringify(report, null, 2), 'utf-8');
    logger.info(`RunReport saved to ${options.output}`);
  }

  process.exit(report.passed ? ExitCode.SUCCESS : ExitCode.SCENARIOS_FAILED);
}

export function registerRunCommand(program: Command): void {
  program
    .command('run [pattern]')
    .description('Run scenario files matching the given glob pattern')
    .option('-r, --reporter <format>', 'Output format: pretty | json | tap', 'pretty')
    .option('-o, --output <file>', 'Write RunReport JSON to this file')
    .option('-c, --concurrency <n>', 'Run n scenarios in parallel', (v) => parseInt(v, 10), 1)
    .option('--tag <tag...>', 'Only run scenarios with these tags')
    .option('--id <id>', 'Run a single scenario by id')
    .option('--runs <n>', 'Override scoring.runs for all scenarios', (v) => parseInt(v, 10))
    .option('--debug', 'Enable verbose logging', false)
    .option('--quiet', 'Suppress all output', false)
    .option('--fail-fast', 'Stop on first scenario failure', false)
    .action(async (pattern: string | undefined, opts: RunOptions) => {
      await runCommand(pattern, opts);
    });
}
