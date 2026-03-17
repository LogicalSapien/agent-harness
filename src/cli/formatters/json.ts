/**
 * JSON formatter — outputs the RunReport as pretty-printed JSON to stdout.
 */
import type { RunReport } from '../../types/report.js';

export function formatReport(report: RunReport): void {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}
