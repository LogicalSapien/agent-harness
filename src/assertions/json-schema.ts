/**
 * JSON Schema assertion — validate response content against a JSON Schema.
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
const AjvConstructor = require('ajv');
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
const addFormats = require('ajv-formats');

import type { Asserter } from './base.js';
import { passResult, failResult, errorResult } from './base.js';
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

type ValidateFn = ((data: unknown) => boolean) & { errors?: Array<{ instancePath: string; message?: string }> };
type AjvInstance = { compile: (schema: object) => ValidateFn };
type AjvStatic = new (opts: object) => AjvInstance;

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
const ajv = new (AjvConstructor as AjvStatic)({ allErrors: true, strict: false });
// eslint-disable-next-line @typescript-eslint/no-unsafe-call
(addFormats as (a: AjvInstance) => void)(ajv);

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

    const errors = validate.errors?.map((e) => `${e.instancePath} ${e.message ?? 'invalid'}`).join('; ');
    return failResult(this.type, Date.now() - start, `JSON schema validation failed: ${errors}`, data, schema);
  },
};
