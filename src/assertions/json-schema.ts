/**
 * JSON Schema assertion — validate response content against a JSON Schema.
 * config: { schema: object, target?: "content" | "toolCallArguments" }
 */
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import type { Asserter } from './base.js';
import { passResult, failResult, errorResult } from './base.js';
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

export const jsonSchemaAsserter: Asserter = {
  type: 'json-schema',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const schema = spec.config['schema'] as Record<string, unknown> | undefined;
    const target = (spec.config['target'] as string | undefined) ?? 'content';

    if (!schema) {
      return errorResult(this.type, Date.now() - start, 'config.schema is required');
    }

    let data: unknown;
    if (target === 'content') {
      const lastMessage = response.messages[response.messages.length - 1];
      const content = lastMessage?.content ?? '';
      try {
        data = JSON.parse(content);
      } catch {
        return failResult(this.type, Date.now() - start, 'Response content is not valid JSON', content);
      }
    } else if (target === 'toolCallArguments') {
      const toolName = spec.config['tool'] as string | undefined;
      const call = toolName
        ? response.toolCallsEmitted.find((tc) => tc.name === toolName)
        : response.toolCallsEmitted[0];
      if (!call) {
        return failResult(this.type, Date.now() - start, `No tool call found${toolName ? ` for "${toolName}"` : ''}`);
      }
      data = call.arguments;
    } else {
      return errorResult(this.type, Date.now() - start, `Unknown target "${target}". Use "content" or "toolCallArguments".`);
    }

    const validate = ajv.compile(schema);
    const valid = validate(data);

    if (valid) {
      return passResult(this.type, Date.now() - start, 'Response matches JSON schema');
    }

    const errors = validate.errors?.map((e) => `${e.instancePath} ${e.message}`).join('; ');
    return failResult(this.type, Date.now() - start, `JSON schema validation failed: ${errors}`, data, schema);
  },
};
