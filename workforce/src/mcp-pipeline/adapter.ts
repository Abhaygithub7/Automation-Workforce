// src/mcp-pipeline/adapter.ts

// --- MCP Tool type (subset of the MCP spec we need) ---

export interface McpTool {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: Record<string, unknown>;
        required?: string[];
    };
}

// --- OpenAI ChatCompletionTool format ---

export interface OpenAITool {
    type: 'function';
    function: {
        name: string;
        description: string;
        parameters: {
            type: string;
            properties: Record<string, unknown>;
            required?: string[];
        };
    };
}

// --- Translation ---

export function translateMcpToolToOpenAI(tool: McpTool): OpenAITool {
    return {
        type: 'function',
        function: {
            name: tool.name,
            description: tool.description,
            parameters: {
                type: tool.inputSchema.type,
                properties: tool.inputSchema.properties,
                ...(tool.inputSchema.required ? { required: tool.inputSchema.required } : {}),
            },
        },
    };
}

export function translateAllTools(tools: McpTool[]): OpenAITool[] {
    return tools.map(translateMcpToolToOpenAI);
}
