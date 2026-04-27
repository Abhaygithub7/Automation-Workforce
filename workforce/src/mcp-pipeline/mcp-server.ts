// src/mcp-pipeline/mcp-server.ts — MCP stdio server connection wrapper
//
// Provides utilities for interacting with MCP servers via the
// Model Context Protocol (JSON-RPC over stdio).
//
// Usage:
//   const config = createMcpServerConfig({
//     name: 'brightdata',
//     command: 'npx',
//     args: ['-y', '@anthropic/mcp-bright-data'],
//     env: { BRIGHTDATA_API_KEY: '...' },
//   });
//
//   const call = buildMcpToolCall('web_search', { query: 'AI trends' });
//   // Send `call` to the MCP server's stdin
//   // Parse the response with `parseMcpToolResult(response)`

// --- Types ---

export interface McpServerConfig {
    name: string;
    command: string;
    args: string[];
    env?: Record<string, string>;
    transport: 'stdio';
}

export interface McpToolCallRequest {
    jsonrpc: '2.0';
    id: number;
    method: 'tools/call';
    params: {
        name: string;
        arguments: Record<string, unknown>;
    };
}

export interface McpToolResponse {
    jsonrpc: '2.0';
    id: number;
    result?: {
        content: Array<{ type: string; text?: string }>;
    };
    error?: {
        code: number;
        message: string;
    };
}

// --- Config builder ---

export function createMcpServerConfig(input: {
    name: string;
    command: string;
    args: string[];
    env?: Record<string, string>;
    transport?: 'stdio';
}): McpServerConfig {
    return {
        name: input.name,
        command: input.command,
        args: [...input.args],
        env: input.env ? { ...input.env } : undefined,
        transport: input.transport ?? 'stdio',
    };
}

// --- Tool call builder ---

let callIdCounter = 0;

export function buildMcpToolCall(
    toolName: string,
    args: Record<string, unknown>,
): McpToolCallRequest {
    return {
        jsonrpc: '2.0',
        id: ++callIdCounter,
        method: 'tools/call',
        params: {
            name: toolName,
            arguments: args,
        },
    };
}

// --- Result parser ---

export function parseMcpToolResult(response: McpToolResponse): string {
    // Check for errors
    if (response.error) {
        throw new Error(response.error.message);
    }

    // Extract text content
    const content = response.result?.content ?? [];
    return content
        .filter(block => block.type === 'text' && block.text)
        .map(block => block.text!)
        .join('\n');
}

// --- MCP BrightData client (wraps MCP stdio connection) ---

export function createMcpBrightDataConfig(apiKey: string, serpZone: string): McpServerConfig {
    return createMcpServerConfig({
        name: 'brightdata',
        command: 'npx',
        args: ['-y', '@anthropic/mcp-bright-data'],
        env: {
            BRIGHTDATA_API_KEY: apiKey,
            BRIGHTDATA_SERP_ZONE: serpZone,
        },
    });
}

export function createMcpFirecrawlConfig(apiKey: string): McpServerConfig {
    return createMcpServerConfig({
        name: 'firecrawl',
        command: 'npx',
        args: ['-y', 'firecrawl-mcp'],
        env: {
            FIRECRAWL_API_KEY: apiKey,
        },
    });
}
