/**
 * Custom assertion — user-supplied function via scenario config.
 * config: { fn: (response: AgentResponse) => boolean | { pass: boolean; message?: string } }
 *
 * Note: 'fn' must be provided programmatically (not via YAML).
 * For YAML-based custom assertions, point to a module: { module: "./my-asserter.js" }
 */
import type { Asserter } from './base.js';
import { passResult, failResult, errorResult } from './base.js';
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

type CustomFnResult = boolean | { pass: boolean; message?: string };
type CustomFn = (response: AgentResponse) => CustomFnResult | Promise<CustomFnResult>;

export const customAsserter: Asserter = {
  type: 'custom',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const fn = spec.config['fn'] as CustomFn | undefined;
    const modulePath = spec.config['module'] as string | undefined;

    let assertFn: CustomFn | undefined = fn;

    if (!assertFn && modulePath) {
      try {
        const mod = await import(modulePath) as { default?: CustomFn; assert?: CustomFn };
        assertFn = mod.default ?? mod.assert;
      } catch (err) {
        return errorResult(this.type, Date.now() - start, `Failed to load custom asserter module "${modulePath}": ${String(err)}`);
      }
    }

    if (!assertFn) {
      return errorResult(this.type, Date.now() - start, 'config.fn or config.module is required for custom assertions');
    }

    try {
      const result = await assertFn(response);
      const pass = typeof result === 'boolean' ? result : result.pass;
      const message = typeof result === 'boolean' ? undefined : result.message;

      return pass
        ? passResult(this.type, Date.now() - start, message ?? 'Custom assertion passed')
        : failResult(this.type, Date.now() - start, message ?? 'Custom assertion failed');
    } catch (err) {
      return errorResult(this.type, Date.now() - start, `Custom assertion threw: ${String(err)}`);
    }
  },
};
