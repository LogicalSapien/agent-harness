/**
 * Asserter plugin contract.
 */
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

export interface Asserter {
  readonly type: string;
  assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult>;
}

export function passResult(type: string, durationMs: number, message?: string): AssertionResult {
  return { type, status: 'pass', message, durationMs };
}

export function failResult(
  type: string,
  durationMs: number,
  message: string,
  actual?: unknown,
  expected?: unknown,
): AssertionResult {
  return { type, status: 'fail', message, actual, expected, durationMs };
}

export function errorResult(type: string, durationMs: number, message: string): AssertionResult {
  return { type, status: 'error', message, durationMs };
}
