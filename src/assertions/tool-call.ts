/**
 * Tool-call assertions — verify sequence, presence, and arguments.
 */
import type { Asserter } from './base.js';
import { passResult, failResult } from './base.js';
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

/**
 * tool-call-sequence: Assert that tool calls were made in an exact order.
 * config: { sequence: string[] }
 * Example: { sequence: ["search_web", "summarise"] }
 */
export const toolCallSequenceAsserter: Asserter = {
  type: 'tool-call-sequence',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const expected = spec.config['sequence'] as string[];
    if (!Array.isArray(expected)) {
      return failResult(this.type, Date.now() - start, 'config.sequence must be an array of tool names');
    }
    const actual = response.toolCallsEmitted.map((tc) => tc.name);
    const passed = JSON.stringify(actual) === JSON.stringify(expected);
    return passed
      ? passResult(this.type, Date.now() - start, `Tool call sequence matched: ${expected.join(' → ')}`)
      : failResult(this.type, Date.now() - start, 'Tool call sequence did not match', actual, expected);
  },
};

/**
 * tool-call-includes: Assert that a specific tool was called (order-independent).
 * config: { tool: string, minTimes?: number, maxTimes?: number }
 */
export const toolCallIncludesAsserter: Asserter = {
  type: 'tool-call-includes',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const toolName = spec.config['tool'] as string;
    const minTimes = (spec.config['minTimes'] as number | undefined) ?? 1;
    const maxTimes = spec.config['maxTimes'] as number | undefined;

    if (!toolName) {
      return failResult(this.type, Date.now() - start, 'config.tool is required');
    }

    const callCount = response.toolCallsEmitted.filter((tc) => tc.name === toolName).length;
    if (callCount < minTimes) {
      return failResult(
        this.type,
        Date.now() - start,
        `Expected "${toolName}" to be called at least ${minTimes} time(s), but was called ${callCount} time(s)`,
        callCount,
        `>= ${minTimes}`,
      );
    }
    if (maxTimes !== undefined && callCount > maxTimes) {
      return failResult(
        this.type,
        Date.now() - start,
        `Expected "${toolName}" to be called at most ${maxTimes} time(s), but was called ${callCount} time(s)`,
        callCount,
        `<= ${maxTimes}`,
      );
    }
    return passResult(this.type, Date.now() - start, `"${toolName}" was called ${callCount} time(s)`);
  },
};

/**
 * tool-call-arguments: Assert that a tool was called with specific arguments.
 * config: { tool: string, arguments: Record<string, unknown>, matchMode?: "exact" | "subset" }
 */
export const toolCallArgumentsAsserter: Asserter = {
  type: 'tool-call-arguments',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const toolName = spec.config['tool'] as string;
    const expectedArgs = spec.config['arguments'] as Record<string, unknown>;
    const matchMode = (spec.config['matchMode'] as string | undefined) ?? 'subset';

    const calls = response.toolCallsEmitted.filter((tc) => tc.name === toolName);
    if (calls.length === 0) {
      return failResult(this.type, Date.now() - start, `Tool "${toolName}" was never called`);
    }

    // Check if any call matches
    for (const call of calls) {
      if (matchMode === 'exact') {
        if (JSON.stringify(call.arguments) === JSON.stringify(expectedArgs)) {
          return passResult(this.type, Date.now() - start, `"${toolName}" was called with expected arguments`);
        }
      } else {
        // subset match
        const allMatch = Object.entries(expectedArgs).every(
          ([k, v]) => JSON.stringify(call.arguments[k]) === JSON.stringify(v),
        );
        if (allMatch) {
          return passResult(this.type, Date.now() - start, `"${toolName}" was called with expected arguments (subset match)`);
        }
      }
    }

    const actualArgs = calls.map((c) => c.arguments);
    return failResult(
      this.type,
      Date.now() - start,
      `"${toolName}" was not called with the expected arguments`,
      actualArgs,
      expectedArgs,
    );
  },
};
