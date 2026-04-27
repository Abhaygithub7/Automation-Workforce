// src/mcp-pipeline/config.ts

const DEFAULT_MODEL = 'stepfun/step-3.5-flash:free';

export interface PipelineConfig {
    openRouter: {
        apiKey: string;
        models: {
            tier1: string;
            tier2: string;
            tier3: string;
        };
    };
    firecrawl: {
        apiKey: string;
    };
    ahrefs: {
        apiKey: string;
    };
    supabase: {
        mcpUrl: string;
    };
}

export function loadConfig(): PipelineConfig {
    const openRouterKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterKey) {
        throw new Error('Missing required environment variable: OPENROUTER_API_KEY');
    }

    return {
        openRouter: {
            apiKey: openRouterKey,
            models: {
                tier1: process.env.OPENROUTER_MODEL_TIER1 || DEFAULT_MODEL,
                tier2: process.env.OPENROUTER_MODEL_TIER2 || DEFAULT_MODEL,
                tier3: process.env.OPENROUTER_MODEL_TIER3 || DEFAULT_MODEL,
            },
        },
        firecrawl: {
            apiKey: process.env.FIRECRAWL_API_KEY || '',
        },
        ahrefs: {
            apiKey: process.env.AHREFS_API_KEY || '',
        },
        supabase: {
            mcpUrl: process.env.SUPABASE_MCP_URL || '',
        },
    };
}
