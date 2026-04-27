// src/mcp-pipeline/supabase-client.ts — Supabase MCP HTTP ROM Client
// Connects to any Supabase project via MCP HTTP protocol for multi-tenant knowledge retrieval.
// Each brand provides their own MCP URL (e.g. https://mcp.supabase.com/mcp?project_ref=xxx)

// --- Types ---

export interface BlogRow {
    title: string;
    description: string | null;
    url: string | null;
    published_at: string | null;
}

export interface SupabaseRomClient {
    isAvailable(): boolean;
    getBlogsByDomain(domain: string): Promise<BlogRow[]>;
    saveBlog(domain: string, title: string, description: string, url: string): Promise<void>;
    ensureTable(): Promise<void>;
    listTables(): Promise<string[]>;
    close(): Promise<void>;
}

export interface SupabaseClientOptions {
    mcpUrl: string;
    authToken?: string;
    fetchFn?: typeof fetch;
}

// --- SQL Templates ---

const SELECT_BLOGS_SQL = (domain: string) =>
    `SELECT title, description, url, published_at FROM blogs WHERE domain = '${domain.replace(/'/g, "''")}' ORDER BY published_at DESC NULLS LAST LIMIT 50;`;

const INSERT_BLOG_SQL = (domain: string, title: string, description: string, url: string) =>
    `INSERT INTO blogs (domain, title, description, url) VALUES ('${domain.replace(/'/g, "''")}', '${title.replace(/'/g, "''")}', '${description.replace(/'/g, "''")}', '${url.replace(/'/g, "''")}') ON CONFLICT DO NOTHING;`;

const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS blogs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    domain TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    url TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_blogs_domain ON blogs(domain);`;

// --- MCP JSON-RPC Helper ---

let _requestId = 0;

async function callMcpTool(
    mcpUrl: string,
    toolName: string,
    args: Record<string, any>,
    authToken?: string,
    fetchFn: typeof fetch = globalThis.fetch,
): Promise<any> {
    const body = {
        jsonrpc: '2.0',
        id: ++_requestId,
        method: 'tools/call',
        params: {
            name: toolName,
            arguments: args,
        },
    };

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    };
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetchFn(mcpUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    });

    const text = await (response as any).text();
    const result = JSON.parse(text);

    if (result.error) {
        throw new Error(result.error.message || 'MCP tool call failed');
    }

    return result.result;
}

function parseToolContent(result: any): string {
    if (!result?.content || !Array.isArray(result.content)) return '[]';
    const textItem = result.content.find((c: any) => c.type === 'text');
    return textItem?.text ?? '[]';
}

// --- Client Factory ---

export function createSupabaseClient(options: SupabaseClientOptions): SupabaseRomClient {
    const { mcpUrl, authToken, fetchFn } = options;
    const available = !!mcpUrl && mcpUrl.length > 0;

    return {
        isAvailable(): boolean {
            return available;
        },

        async getBlogsByDomain(domain: string): Promise<BlogRow[]> {
            if (!available) return [];
            try {
                const result = await callMcpTool(
                    mcpUrl, 'execute_sql',
                    { query: SELECT_BLOGS_SQL(domain) },
                    authToken, fetchFn,
                );
                return JSON.parse(parseToolContent(result)) as BlogRow[];
            } catch {
                return [];
            }
        },

        async saveBlog(domain: string, title: string, description: string, url: string): Promise<void> {
            if (!available) return;
            try {
                await callMcpTool(
                    mcpUrl, 'execute_sql',
                    { query: INSERT_BLOG_SQL(domain, title, description, url) },
                    authToken, fetchFn,
                );
            } catch {
                // Graceful — duplicate or connection issue
            }
        },

        async ensureTable(): Promise<void> {
            if (!available) return;
            await callMcpTool(
                mcpUrl, 'apply_migration',
                { name: 'create_blogs_table', statements: [CREATE_TABLE_SQL] },
                authToken, fetchFn,
            );
        },

        async listTables(): Promise<string[]> {
            if (!available) return [];
            try {
                const result = await callMcpTool(
                    mcpUrl, 'list_tables',
                    {},
                    authToken, fetchFn,
                );
                const tables = JSON.parse(parseToolContent(result)) as { schema: string; name: string }[];
                return tables.map(t => t.name);
            } catch {
                return [];
            }
        },

        async close(): Promise<void> {
            // HTTP is stateless — nothing to close
        },
    };
}
