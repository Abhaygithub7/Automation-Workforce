// src/mcp-pipeline/openrouter.ts
import type { OpenAITool } from './adapter.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

// --- Types ---

export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface ToolCall {
    id: string;
    name: string;
    arguments: string;
}

export interface CompletionRequest {
    tier: 1 | 2 | 3;
    systemPrompt: string;
    userPrompt: string;
    tools?: OpenAITool[];
}

export interface CompletionResult {
    content: string;
    toolCalls?: ToolCall[];
}

export interface OpenRouterProvider {
    complete(request: CompletionRequest): Promise<CompletionResult>;
}

export interface OpenRouterConfig {
    apiKey: string;
    models: { tier1: string; tier2: string; tier3: string };
    fetch?: typeof fetch;
}

// --- Factory ---

export function createOpenRouterProvider(config: OpenRouterConfig): OpenRouterProvider {
    const fetchFn = config.fetch ?? globalThis.fetch;

    const tierToModel: Record<number, string> = {
        1: config.models.tier1,
        2: config.models.tier2,
        3: config.models.tier3,
    };

    return {
        async complete(request: CompletionRequest): Promise<CompletionResult> {
            const messages: ChatMessage[] = [
                { role: 'system', content: request.systemPrompt },
                { role: 'user', content: request.userPrompt },
            ];

            const body: Record<string, unknown> = {
                model: tierToModel[request.tier],
                messages,
            };

            if (request.tools && request.tools.length > 0) {
                body.tools = request.tools;
            }

            const response = await fetchFn(OPENROUTER_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${config.apiKey}`,
                },
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                let errorMessage = `OpenRouter API error (${response.status})`;
                try {
                    const errData = await response.json() as Record<string, any>;
                    errorMessage = errData.error?.message ?? errorMessage;
                } catch {
                    errorMessage += `: ${await response.text().catch(() => 'Unknown error')}`;
                }
                throw new Error(errorMessage);
            }

            const data = await response.json() as Record<string, any>;

            const choice = data.choices?.[0]?.message;
            const content = choice?.content ?? '';
            const toolCalls = choice?.tool_calls?.map((tc: {
                id: string;
                function: { name: string; arguments: string };
            }) => ({
                id: tc.id,
                name: tc.function.name,
                arguments: tc.function.arguments,
            }));

            return {
                content,
                ...(toolCalls ? { toolCalls } : {}),
            };
        },
    };
}
