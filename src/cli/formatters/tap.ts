/**
 * TAP (Test Anything Protocol) formatter — for integration with tap consumers.
 */
import type { RunReport } from '../../types/report.js';

export function formatReport(report: RunReport): void {
  const total = report.summary.total;
  process.stdout.write(`TAP version 14\n1..${total}\n`);

  let testNum = 1;
  for (const scenario of report.scenarios) {
    const ok = scenario.passed ? 'ok' : 'not ok';
    process.stdout.write(`${ok} ${testNum++} - ${scenario.scenarioName}\n`);
    if (!scenario.passed) {
      process.stdout.write(`  ---\n`);
      process.stdout.write(`  passRate: ${scenario.passRate}\n`);
      process.stdout.write(`  ...\n`);
    }
  }
}
