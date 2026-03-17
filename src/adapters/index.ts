import type { AgentAdapter } from '../types/adapter.js';
import { AnthropicAdapter } from './anthropic.js';
import { OpenAIAdapter } from './openai.js';
import { MockAdapter } from './mock.js';
import { HarnessError } from '../utils/errors.js';

const BUILT_IN_ADAPTERS: Record<string, AgentAdapter> = {
  anthropic: new AnthropicAdapter(),
  openai: new OpenAIAdapter(),
  mock: new MockAdapter(),
};

const customAdapters: Record<string, AgentAdapter> = {};

export function registerAdapter(id: string, adapter: AgentAdapter): void {
  customAdapters[id] = adapter;
}

export function resolveAdapter(id: string): AgentAdapter {
  const adapter = customAdapters[id] ?? BUILT_IN_ADAPTERS[id];
  if (!adapter) {
    throw new HarnessError(
      `Adapter "${id}" not found. Available: ${[...Object.keys(BUILT_IN_ADAPTERS), ...Object.keys(customAdapters)].join(', ')}`,
      'ADAPTER_NOT_FOUND',
    );
  }
  return adapter;
}

export { AnthropicAdapter, OpenAIAdapter, MockAdapter };
