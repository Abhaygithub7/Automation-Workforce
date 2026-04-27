// tests/mcp-pipeline/adapter.test.ts
import { describe, it, expect } from 'vitest';
import {
    translateMcpToolToOpenAI,
    translateAllTools,
    type McpTool,
} from '../../src/mcp-pipeline/adapter.js';

describe('translateMcpToolToOpenAI', () => {
    it('translates a basic MCP tool to OpenAI function format', () => {
        const mcpTool: McpTool = {
            name: 'search_engine',
            description: 'Search Google via BrightData SERP API',
            inputSchema: {
                type: 'object',
                properties: {
                    query: { type: 'string', description: 'The search query' },
                },
                required: ['query'],
            },
        };

        const result = translateMcpToolToOpenAI(mcpTool);

        expect(result.type).toBe('function');
        expect(result.function.name).toBe('search_engine');
        expect(result.function.description).toBe('Search Google via BrightData SERP API');
        expect(result.function.parameters).toEqual({
            type: 'object',
            properties: {
                query: { type: 'string', description: 'The search query' },
            },
            required: ['query'],
        });
    });

    it('handles tools with nested object properties', () => {
        const mcpTool: McpTool = {
            name: 'scrape_page',
            description: 'Scrape a URL',
            inputSchema: {
                type: 'object',
                properties: {
                    url: { type: 'string' },
                    options: {
                        type: 'object',
                        properties: {
                            format: { type: 'string', description: 'Output format' },
                        },
                    },
                },
                required: ['url'],
            },
        };

        const result = translateMcpToolToOpenAI(mcpTool);

        expect(result.function.parameters.properties.options).toBeDefined();
        expect(result.function.parameters.properties.options.type).toBe('object');
    });

    it('handles tools with array properties', () => {
        const mcpTool: McpTool = {
            name: 'batch_search',
            description: 'Search multiple queries',
            inputSchema: {
                type: 'object',
                properties: {
                    queries: { type: 'array', items: { type: 'string' } },
                },
                required: ['queries'],
            },
        };

        const result = translateMcpToolToOpenAI(mcpTool);

        expect(result.function.parameters.properties.queries.type).toBe('array');
    });

    it('handles tools with no required fields', () => {
        const mcpTool: McpTool = {
            name: 'simple_tool',
            description: 'A simple tool',
            inputSchema: {
                type: 'object',
                properties: {
                    optional_param: { type: 'string' },
                },
            },
        };

        const result = translateMcpToolToOpenAI(mcpTool);

        expect(result.function.parameters.required).toBeUndefined();
    });

    it('handles tools with empty description', () => {
        const mcpTool: McpTool = {
            name: 'no_desc',
            description: '',
            inputSchema: {
                type: 'object',
                properties: {},
            },
        };

        const result = translateMcpToolToOpenAI(mcpTool);

        expect(result.function.description).toBe('');
    });
});

describe('translateAllTools', () => {
    it('translates an array of MCP tools', () => {
        const tools: McpTool[] = [
            {
                name: 'tool_a',
                description: 'Tool A',
                inputSchema: { type: 'object', properties: {} },
            },
            {
                name: 'tool_b',
                description: 'Tool B',
                inputSchema: { type: 'object', properties: { x: { type: 'number' } }, required: ['x'] },
            },
        ];

        const results = translateAllTools(tools);

        expect(results).toHaveLength(2);
        expect(results[0].function.name).toBe('tool_a');
        expect(results[1].function.name).toBe('tool_b');
    });

    it('returns empty array for empty input', () => {
        expect(translateAllTools([])).toEqual([]);
    });
});
