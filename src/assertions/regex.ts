/**
 * Regex assertion — match a pattern against the response content.
 * config: { pattern: string, flags?: string, invert?: boolean }
 */
import type { Asserter } from './base.js';
import { passResult, failResult, errorResult } from './base.js';
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

export const regexAsserter: Asserter = {
  type: 'regex',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const pattern = spec.config['pattern'] as string | undefined;
    const flags = (spec.config['flags'] as string | undefined) ?? '';
    const invert = (spec.config['invert'] as boolean | undefined) ?? false;

    if (!pattern) {
      return errorResult(this.type, Date.now() - start, 'config.pattern is required');
    }

    let regex: RegExp;
    try {
      regex = new RegExp(pattern, flags);
    } catch {
      return errorResult(this.type, Date.now() - start, `Invalid regex pattern: ${pattern}`);
    }

    const lastMessage = response.messages[response.messages.length - 1];
    const content = lastMessage?.content ?? '';
    const matches = regex.test(content);

    if (invert) {
      return matches
        ? failResult(this.type, Date.now() - start, `Content matched pattern "${pattern}" but should not have`, content, `NOT /${pattern}/${flags}`)
        : passResult(this.type, Date.now() - start, `Content did not match pattern "${pattern}" as expected`);
    }

    return matches
      ? passResult(this.type, Date.now() - start, `Content matched pattern "${pattern}"`)
      : failResult(this.type, Date.now() - start, `Content did not match pattern "${pattern}"`, content, `/${pattern}/${flags}`);
  },
};
