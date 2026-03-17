import { regexAsserter } from '../../../src/assertions/regex.js';
import type { AgentResponse } from '../../../src/types/adapter.js';

function responseWithContent(content: string): AgentResponse {
  return {
    messages: [{ role: 'assistant', content }],
    toolCallsEmitted: [],
    inputTokens: 10,
    outputTokens: 10,
    latencyMs: 50,
  };
}

describe('regex asserter', () => {
  it('passes when content matches pattern', async () => {
    const result = await regexAsserter.assert(
      { type: 'regex', config: { pattern: 'temperature', flags: 'i' } },
      responseWithContent('The temperature today is 20°C'),
    );
    expect(result.status).toBe('pass');
  });

  it('fails when content does not match', async () => {
    const result = await regexAsserter.assert(
      { type: 'regex', config: { pattern: 'forecast' } },
      responseWithContent('The temperature today is 20°C'),
    );
    expect(result.status).toBe('fail');
  });

  it('passes with invert=true when pattern does not match', async () => {
    const result = await regexAsserter.assert(
      { type: 'regex', config: { pattern: 'error', invert: true } },
      responseWithContent('Everything looks great!'),
    );
    expect(result.status).toBe('pass');
  });

  it('errors on invalid pattern', async () => {
    const result = await regexAsserter.assert(
      { type: 'regex', config: { pattern: '[invalid' } },
      responseWithContent('anything'),
    );
    expect(result.status).toBe('error');
  });
});
