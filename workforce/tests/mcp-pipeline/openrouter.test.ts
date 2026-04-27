// tests/mcp-pipeline/openrouter.test.ts
import { describe, it, expect } from 'vitest';
import {
    createOpenRouterProvider,
    type OpenRouterProvider,
    type ChatMessage,
} from '../../src/mcp-pipeline/openrouter.js';
import type { OpenAITool } from '../../src/mcp-pipeline/adapter.js';

describe('createOpenRouterProvider', () => {
    // We inject a fake fetch so we never hit the real API
    function fakeFetch(responseBody: unknown) {
        return async (_url: string, _init: RequestInit) => ({
            ok: true,
            json: async () => responseBody,
        });
    }

    function makeProvider(fetchFn: ReturnType<typeof fakeFetch>) {
        return createOpenRouterProvider({
            apiKey: 'sk-or-test',
            models: {
                tier1: 'model-t1',
                tier2: 'model-t2',
                tier3: 'model-t3',
            },
            fetch: fetchFn as unknown as typeof fetch,
        });
    }

    it('sends a chat completion request and returns the content', async () => {
        const provider = makeProvider(
            fakeFetch({
                choices: [{ message: { content: 'Hello from StepFun' } }],
            }),
        );

        const result = await provider.complete({
            tier: 2,
            systemPrompt: 'You are TORA.',
            userPrompt: 'Research AI video commerce',
        });

        expect(result.content).toBe('Hello from StepFun');
    });

    it('selects the correct model based on tier', async () => {
        let capturedBody: Record<string, unknown> = {};
        const fetchSpy = async (url: string, init: RequestInit) => {
            capturedBody = JSON.parse(init.body as string);
            return { ok: true, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) };
        };

        const provider = makeProvider(fetchSpy as unknown as ReturnType<typeof fakeFetch>);
        await provider.complete({ tier: 1, systemPrompt: 's', userPrompt: 'u' });
        expect(capturedBody.model).toBe('model-t1');

        await provider.complete({ tier: 3, systemPrompt: 's', userPrompt: 'u' });
        expect(capturedBody.model).toBe('model-t3');
    });

    it('sends system and user messages in correct format', async () => {
        let capturedBody: Record<string, unknown> = {};
        const fetchSpy = async (_url: string, init: RequestInit) => {
            capturedBody = JSON.parse(init.body as string);
            return { ok: true, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) };
        };
        const provider = makeProvider(fetchSpy as unknown as ReturnType<typeof fakeFetch>);

        await provider.complete({
            tier: 2,
            systemPrompt: 'You are SIMON.',
            userPrompt: 'Review this draft.',
        });

        const messages = capturedBody.messages as ChatMessage[];
        expect(messages[0]).toEqual({ role: 'system', content: 'You are SIMON.' });
        expect(messages[1]).toEqual({ role: 'user', content: 'Review this draft.' });
    });

    it('includes tools in the request when provided', async () => {
        let capturedBody: Record<string, unknown> = {};
        const fetchSpy = async (_url: string, init: RequestInit) => {
            capturedBody = JSON.parse(init.body as string);
            return { ok: true, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) };
        };
        const provider = makeProvider(fetchSpy as unknown as ReturnType<typeof fakeFetch>);

        const tools: OpenAITool[] = [
            {
                type: 'function',
                function: {
                    name: 'search_engine',
                    description: 'Search Google',
                    parameters: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] },
                },
            },
        ];

        await provider.complete({
            tier: 2,
            systemPrompt: 'You are TORA.',
            userPrompt: 'Search for trends',
            tools,
        });

        expect(capturedBody.tools).toEqual(tools);
    });

    it('returns tool_calls when the model responds with them', async () => {
        const provider = makeProvider(
            fakeFetch({
                choices: [{
                    message: {
                        content: null,
                        tool_calls: [{
                            id: 'call_123',
                            type: 'function',
                            function: { name: 'search_engine', arguments: '{"q":"AI video"}' },
                        }],
                    },
                }],
            }),
        );

        const result = await provider.complete({
            tier: 2,
            systemPrompt: 's',
            userPrompt: 'u',
        });

        expect(result.content).toBe('');
        expect(result.toolCalls).toHaveLength(1);
        expect(result.toolCalls![0].name).toBe('search_engine');
        expect(result.toolCalls![0].arguments).toBe('{"q":"AI video"}');
    });

    it('throws on API error response', async () => {
        const failFetch = async () => ({
            ok: false,
            json: async () => ({ error: { message: 'Rate limited' } }),
        });

        const provider = makeProvider(failFetch as unknown as ReturnType<typeof fakeFetch>);

        await expect(
            provider.complete({ tier: 2, systemPrompt: 's', userPrompt: 'u' }),
        ).rejects.toThrow('Rate limited');
    });
});
