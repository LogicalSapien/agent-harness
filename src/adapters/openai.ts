/**
 * OpenAI adapter — also covers any OpenAI-compatible endpoint (Ollama, Together, etc.)
 */
import OpenAI from 'openai';
import type { AgentAdapter, AdapterConfig, AgentResponse, Message, ToolCall } from '../types/adapter.js';
import { HarnessError } from '../utils/errors.js';
import { estimateTokenCost } from '../utils/pricing.js';
import { logger } from '../utils/logger.js';

export class OpenAIAdapter implements AgentAdapter {
  readonly providerId = 'openai';

  async invoke(messages: Message[], config: AdapterConfig): Promise<AgentResponse> {
    const apiKey = config.apiKey ?? process.env['OPENAI_API_KEY'] ?? 'not-needed';

    const client = new OpenAI({
      apiKey,
      baseURL: config.baseURL,
      timeout: config.timeoutMs ?? 120_000,
    });

    const openaiMessages: OpenAI.ChatCompletionMessageParam[] = messages.map((m) => {
      if (m.role === 'tool' && m.toolCallId) {
        return {
          role: 'tool' as const,
          tool_call_id: m.toolCallId,
          content: m.content,
        };
      }
      if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: 'assistant' as const,
          content: m.content || null,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function' as const,
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments),
            },
          })),
        };
      }
      return {
        role: m.role as 'user' | 'assistant',
        content: m.content,
      };
    });

    if (config.systemPrompt) {
      openaiMessages.unshift({ role: 'system', content: config.systemPrompt });
    }

    const tools: OpenAI.ChatCompletionTool[] | undefined = config.tools?.map((t) => ({
      type: 'function' as const,
      function: {
        name: t.name,
        description: t.description,
        parameters: t.inputSchema,
      },
    }));

    const startTime = Date.now();

    try {
      logger.debug('Invoking OpenAI adapter', { model: config.model, messageCount: messages.length });

      const response = await client.chat.completions.create({
        model: config.model,
        messages: openaiMessages,
        max_tokens: config.maxTokens ?? 1024,
        temperature: config.temperature,
        tools: tools && tools.length > 0 ? tools : undefined,
      });

      const latencyMs = Date.now() - startTime;
      const choice = response.choices[0];
      if (!choice) {
        throw new HarnessError('OpenAI returned no choices', 'ADAPTER_INVOKE_ERROR');
      }

      const toolCallsEmitted: ToolCall[] = (choice.message.tool_calls ?? []).map((tc) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: JSON.parse(tc.function.arguments) as Record<string, unknown>,
      }));

      const assistantMessage: Message = {
        role: 'assistant',
        content: choice.message.content ?? '',
        toolCalls: toolCallsEmitted.length > 0 ? toolCallsEmitted : undefined,
      };

      return {
        messages: [...messages, assistantMessage],
        toolCallsEmitted,
        inputTokens: response.usage?.prompt_tokens ?? 0,
        outputTokens: response.usage?.completion_tokens ?? 0,
        latencyMs,
        rawResponse: response,
      };
    } catch (err) {
      if (err instanceof OpenAI.APIError) {
        throw new HarnessError(
          `OpenAI API error ${err.status}: ${err.message}`,
          err.status === 408 ? 'ADAPTER_TIMEOUT' : 'ADAPTER_INVOKE_ERROR',
          err,
        );
      }
      throw new HarnessError(`OpenAI adapter error: ${String(err)}`, 'ADAPTER_INVOKE_ERROR', err);
    }
  }

  estimateCost(response: AgentResponse, model: string): number {
    return estimateTokenCost(response.inputTokens, response.outputTokens, model);
  }
}
