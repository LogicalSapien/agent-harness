/**
 * Anthropic Claude adapter — uses the official @anthropic-ai/sdk.
 */
import Anthropic from '@anthropic-ai/sdk';
import type { AgentAdapter, AdapterConfig, AgentResponse, Message, ToolCall } from '../types/adapter.js';
import { HarnessError } from '../utils/errors.js';
import { estimateTokenCost } from '../utils/pricing.js';
import { logger } from '../utils/logger.js';

export class AnthropicAdapter implements AgentAdapter {
  readonly providerId = 'anthropic';

  async invoke(messages: Message[], config: AdapterConfig): Promise<AgentResponse> {
    const apiKey = config.apiKey ?? process.env['ANTHROPIC_API_KEY'];
    if (!apiKey) {
      throw new HarnessError(
        'Anthropic API key not found. Set ANTHROPIC_API_KEY env var or adapterConfig.apiKey.',
        'ADAPTER_INVOKE_ERROR',
      );
    }

    const client = new Anthropic({ apiKey });
    const startTime = Date.now();

    const anthropicMessages = messages
      .filter((m) => m.role !== 'tool' || m.toolCallId !== undefined)
      .map((m): Anthropic.MessageParam => {
        if (m.role === 'tool' && m.toolCallId) {
          return {
            role: 'user',
            content: [{ type: 'tool_result', tool_use_id: m.toolCallId, content: m.content }],
          };
        }
        return { role: m.role as 'user' | 'assistant', content: m.content };
      });

    const tools: Anthropic.Tool[] | undefined = config.tools?.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.inputSchema as Anthropic.Tool['input_schema'],
    }));

    try {
      logger.debug('Invoking Anthropic adapter', { model: config.model });

      const createParams: Anthropic.MessageCreateParamsNonStreaming = {
        model: config.model,
        max_tokens: config.maxTokens ?? 1024,
        messages: anthropicMessages,
        ...(config.systemPrompt ? { system: config.systemPrompt } : {}),
        ...(tools && tools.length > 0 ? { tools } : {}),
        ...(config.temperature !== undefined ? { temperature: config.temperature } : {}),
      };

      const response = await client.messages.create(createParams);
      const latencyMs = Date.now() - startTime;
      const toolCallsEmitted: ToolCall[] = [];
      let textContent = '';

      for (const block of response.content) {
        if (block.type === 'text') {
          textContent += block.text;
        } else if (block.type === 'tool_use') {
          toolCallsEmitted.push({
            id: block.id,
            name: block.name,
            arguments: block.input as Record<string, unknown>,
          });
        }
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: textContent,
        ...(toolCallsEmitted.length > 0 ? { toolCalls: toolCallsEmitted } : {}),
      };

      return {
        messages: [...messages, assistantMessage],
        toolCallsEmitted,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        latencyMs,
        rawResponse: response,
      };
    } catch (err) {
      if (err instanceof Anthropic.APIError) {
        throw new HarnessError(
          `Anthropic API error ${err.status}: ${err.message}`,
          err.status === 408 ? 'ADAPTER_TIMEOUT' : 'ADAPTER_INVOKE_ERROR',
          err,
        );
      }
      throw new HarnessError(`Anthropic adapter error: ${String(err)}`, 'ADAPTER_INVOKE_ERROR', err);
    }
  }

  estimateCost(response: AgentResponse, model: string): number {
    return estimateTokenCost(response.inputTokens, response.outputTokens, model);
  }
}
