/**
 * Human-readable terminal formatter with colours.
 */
import chalk from 'chalk';
import type { RunReport, ScenarioReport, RunResult } from '../../types/report.js';

const PASS = chalk.green('✓');
const FAIL = chalk.red('✗');
const ERROR = chalk.yellow('⚠');
const SKIP = chalk.grey('–');

function statusIcon(status: string): string {
  if (status === 'pass') return PASS;
  if (status === 'fail') return FAIL;
  if (status === 'error') return ERROR;
  return SKIP;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatCost(usd: number): string {
  if (usd < 0.0001) return '<$0.0001';
  return `$${usd.toFixed(4)}`;
}

function printRunResult(run: RunResult, showDetails: boolean): void {
  const icon = statusIcon(run.status);
  process.stdout.write(`    Run #${run.runIndex + 1}: ${icon} ${run.status.toUpperCase()}`);
  process.stdout.write(`  ${formatDuration(run.totalLatencyMs)}  ${formatCost(run.totalCostUsd)}`);
  if (run.budgetViolations.length > 0) {
    process.stdout.write(chalk.red(`  [budget exceeded: ${run.budgetViolations.map((v) => v.metric).join(', ')}]`));
  }
  process.stdout.write('\n');

  if (showDetails) {
    for (const step of run.steps) {
      process.stdout.write(`      ${statusIcon(step.status)} Step: ${step.stepId}\n`);
      if (step.error) {
        process.stdout.write(chalk.red(`        Error: ${step.error}\n`));
      }
      for (const a of step.assertions) {
        const icon2 = statusIcon(a.status);
        process.stdout.write(`        ${icon2} [${a.type}] ${a.message ?? ''}\n`);
        if (a.status === 'fail' && a.actual !== undefined) {
          process.stdout.write(chalk.grey(`          actual:   ${JSON.stringify(a.actual)}\n`));
          process.stdout.write(chalk.grey(`          expected: ${JSON.stringify(a.expected)}\n`));
        }
      }
    }
  }
}

function printScenarioReport(report: ScenarioReport, verbose: boolean): void {
  const icon = report.passed ? PASS : FAIL;
  const passInfo = report.runs.length > 1
    ? chalk.grey(` (${(report.passRate * 100).toFixed(0)}% pass rate)`)
    : '';

  process.stdout.write(`\n  ${icon} ${report.scenarioName}${passInfo}\n`);
  process.stdout.write(chalk.grey(`     p50: ${formatDuration(report.p50LatencyMs)}  p95: ${formatDuration(report.p95LatencyMs)}  avg cost: ${formatCost(report.meanCostUsd)}\n`));

  const showRunDetails = verbose || !report.passed;
  for (const run of report.runs) {
    if (!report.passed || verbose) {
      printRunResult(run, showRunDetails);
    }
  }
}

export function formatReport(report: RunReport, verbose = false): void {
  process.stdout.write(chalk.bold('\nagent-harness\n'));
  process.stdout.write(chalk.grey(`${'─'.repeat(50)}\n`));

  for (const scenario of report.scenarios) {
    printScenarioReport(scenario, verbose);
  }

  process.stdout.write(chalk.grey(`\n${'─'.repeat(50)}\n`));

  const { total, passed, failed, errored } = report.summary;
  const statusLine = report.passed
    ? chalk.green.bold(`All ${total} scenario(s) passed`)
    : chalk.red.bold(`${failed + errored} of ${total} scenario(s) failed`);

  process.stdout.write(`${statusLine}\n`);
  process.stdout.write(
    chalk.grey(
      `Passed: ${passed}  Failed: ${failed}  Errored: ${errored}  Duration: ${formatDuration(report.totalDurationMs)}\n\n`,
    ),
  );
}
