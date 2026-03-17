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
  const r: AssertionResult = { type, status: 'pass', durationMs };
  if (message !== undefined) r.message = message;
  return r;
}

export function failResult(
  type: string,
  durationMs: number,
  message: string,
  actual?: unknown,
  expected?: unknown,
): AssertionResult {
  const r: AssertionResult = { type, status: 'fail', message, durationMs };
  if (actual !== undefined) r.actual = actual;
  if (expected !== undefined) r.expected = expected;
  return r;
}

export function errorResult(type: string, durationMs: number, message: string): AssertionResult {
  return { type, status: 'error', message, durationMs };
}
