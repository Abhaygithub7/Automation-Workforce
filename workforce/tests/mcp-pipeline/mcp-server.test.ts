// tests/mcp-pipeline/mcp-server.test.ts
import { describe, it, expect } from 'vitest';
import {
    createMcpServerConfig,
    parseMcpToolResult,
    buildMcpToolCall,
    type McpServerConfig,
    type McpToolCallRequest,
} from '../../src/mcp-pipeline/mcp-server.js';

describe('createMcpServerConfig', () => {
    it('creates a BrightData MCP server config', () => {
        const config = createMcpServerConfig({
            name: 'brightdata',
            command: 'npx',
            args: ['-y', '@anthropic/mcp-bright-data'],
            env: { BRIGHTDATA_API_KEY: 'test-key', BRIGHTDATA_SERP_ZONE: 'zone1' },
        });

        expect(config.name).toBe('brightdata');
        expect(config.command).toBe('npx');
        expect(config.args).toContain('@anthropic/mcp-bright-data');
        expect(config.env!.BRIGHTDATA_API_KEY).toBe('test-key');
        expect(config.transport).toBe('stdio');
    });

    it('creates a Firecrawl MCP server config', () => {
        const config = createMcpServerConfig({
            name: 'firecrawl',
            command: 'npx',
            args: ['-y', 'firecrawl-mcp'],
            env: { FIRECRAWL_API_KEY: 'fc-key' },
        });

        expect(config.name).toBe('firecrawl');
        expect(config.transport).toBe('stdio');
    });

    it('defaults to stdio transport', () => {
        const config = createMcpServerConfig({
            name: 'test',
            command: 'echo',
            args: [],
        });
        expect(config.transport).toBe('stdio');
    });
});

describe('buildMcpToolCall', () => {
    it('creates a valid MCP tool call request', () => {
        const call = buildMcpToolCall('web_search', { query: 'AI trends', count: 10 });
        expect(call.method).toBe('tools/call');
        expect(call.params.name).toBe('web_search');
        expect(call.params.arguments.query).toBe('AI trends');
        expect(call.params.arguments.count).toBe(10);
    });

    it('uses the MCP JSON-RPC format', () => {
        const call = buildMcpToolCall('scrape', { url: 'https://example.com' });
        expect(call.jsonrpc).toBe('2.0');
        expect(call.id).toBeDefined();
        expect(typeof call.id).toBe('number');
    });
});

describe('parseMcpToolResult', () => {
    it('extracts text content from MCP response', () => {
        const mcpResponse = {
            jsonrpc: '2.0',
            id: 1,
            result: {
                content: [{ type: 'text', text: 'Search result data here' }],
            },
        };
        const text = parseMcpToolResult(mcpResponse);
        expect(text).toBe('Search result data here');
    });

    it('concatenates multiple text content blocks', () => {
        const mcpResponse = {
            jsonrpc: '2.0',
            id: 1,
            result: {
                content: [
                    { type: 'text', text: 'Part 1' },
                    { type: 'text', text: 'Part 2' },
                ],
            },
        };
        const text = parseMcpToolResult(mcpResponse);
        expect(text).toContain('Part 1');
        expect(text).toContain('Part 2');
    });

    it('handles error responses', () => {
        const mcpResponse = {
            jsonrpc: '2.0',
            id: 1,
            error: { code: -32600, message: 'Invalid request' },
        };
        expect(() => parseMcpToolResult(mcpResponse)).toThrow('Invalid request');
    });

    it('returns empty string for empty content', () => {
        const mcpResponse = {
            jsonrpc: '2.0',
            id: 1,
            result: { content: [] },
        };
        expect(parseMcpToolResult(mcpResponse)).toBe('');
    });
});
