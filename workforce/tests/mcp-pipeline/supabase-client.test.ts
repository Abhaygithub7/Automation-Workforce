// tests/mcp-pipeline/supabase-client.test.ts — TDD for Supabase MCP HTTP ROM client
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    createSupabaseClient,
    type SupabaseRomClient,
    type BlogRow,
} from '../../src/mcp-pipeline/supabase-client.js';

// --- MCP HTTP Mock ---

function createMockFetch(toolResponses: Record<string, any> = {}) {
    return vi.fn().mockImplementation(async (url: string, options: any) => {
        const body = JSON.parse(options.body);
        const toolName = body.params?.name;
        const responseData = toolResponses[toolName] ?? { content: [{ type: 'text', text: '[]' }] };

        return {
            ok: true,
            headers: { get: () => 'application/json' },
            json: async () => ({
                jsonrpc: '2.0',
                id: body.id,
                result: responseData,
            }),
            text: async () => JSON.stringify({
                jsonrpc: '2.0',
                id: body.id,
                result: responseData,
            }),
        };
    });
}

describe('Supabase MCP HTTP ROM Client', () => {
    describe('createSupabaseClient', () => {
        it('returns a client with getBlogsByDomain, saveBlog, isAvailable, close, listTables', () => {
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: createMockFetch(),
            });
            expect(typeof client.getBlogsByDomain).toBe('function');
            expect(typeof client.saveBlog).toBe('function');
            expect(typeof client.isAvailable).toBe('function');
            expect(typeof client.close).toBe('function');
            expect(typeof client.listTables).toBe('function');
        });

        it('isAvailable returns true when MCP URL is provided', () => {
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: createMockFetch(),
            });
            expect(client.isAvailable()).toBe(true);
        });

        it('isAvailable returns false when no MCP URL', () => {
            const client = createSupabaseClient({ mcpUrl: '' });
            expect(client.isAvailable()).toBe(false);
        });
    });

    describe('getBlogsByDomain', () => {
        it('calls execute_sql with SELECT query and returns parsed rows', async () => {
            const blogs: BlogRow[] = [
                { title: 'UGC Trends 2026', description: 'Deep dive into UGC', url: 'https://vyrill.com/blog/ugc', published_at: '2026-01-15' },
                { title: 'Video ROI', description: 'Measuring ROI', url: 'https://vyrill.com/blog/roi', published_at: '2026-02-10' },
            ];
            const mockFetch = createMockFetch({
                execute_sql: { content: [{ type: 'text', text: JSON.stringify(blogs) }] },
            });
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            const result = await client.getBlogsByDomain('vyrill.com');

            expect(result).toHaveLength(2);
            expect(result[0].title).toBe('UGC Trends 2026');
            // Verify the fetch was called with execute_sql
            const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
            expect(callBody.method).toBe('tools/call');
            expect(callBody.params.name).toBe('execute_sql');
            expect(callBody.params.arguments.query).toContain('SELECT');
            expect(callBody.params.arguments.query).toContain('vyrill.com');
        });

        it('returns empty array when no blogs found', async () => {
            const mockFetch = createMockFetch({
                execute_sql: { content: [{ type: 'text', text: '[]' }] },
            });
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            const result = await client.getBlogsByDomain('unknown.com');
            expect(result).toEqual([]);
        });

        it('returns empty array on fetch error (graceful degradation)', async () => {
            const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            const result = await client.getBlogsByDomain('vyrill.com');
            expect(result).toEqual([]);
        });

        it('returns empty array when client is not available', async () => {
            const client = createSupabaseClient({ mcpUrl: '' });
            const result = await client.getBlogsByDomain('vyrill.com');
            expect(result).toEqual([]);
        });
    });

    describe('saveBlog', () => {
        it('calls execute_sql with INSERT query', async () => {
            const mockFetch = createMockFetch();
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            await client.saveBlog('vyrill.com', 'New Blog', 'Description', 'https://vyrill.com/new');

            const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
            expect(callBody.params.name).toBe('execute_sql');
            expect(callBody.params.arguments.query).toContain('INSERT');
            expect(callBody.params.arguments.query).toContain('vyrill.com');
        });

        it('handles errors gracefully', async () => {
            const mockFetch = vi.fn().mockRejectedValue(new Error('Write failed'));
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            await expect(
                client.saveBlog('vyrill.com', 'Test', 'Desc', 'https://test.com')
            ).resolves.not.toThrow();
        });

        it('does nothing when client is not available', async () => {
            const client = createSupabaseClient({ mcpUrl: '' });
            await expect(
                client.saveBlog('vyrill.com', 'Test', 'Desc', 'https://test.com')
            ).resolves.not.toThrow();
        });
    });

    describe('listTables', () => {
        it('calls list_tables tool and returns table names', async () => {
            const mockFetch = createMockFetch({
                list_tables: {
                    content: [{
                        type: 'text', text: JSON.stringify([
                            { schema: 'public', name: 'blogs' },
                            { schema: 'public', name: 'users' },
                        ])
                    }]
                },
            });
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            const tables = await client.listTables();
            expect(tables).toContain('blogs');
            expect(tables).toContain('users');
        });
    });

    describe('ensureTable', () => {
        it('calls apply_migration with CREATE TABLE SQL', async () => {
            const mockFetch = createMockFetch();
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: mockFetch,
            });

            await client.ensureTable();

            const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
            expect(callBody.params.name).toBe('apply_migration');
            expect(callBody.params.arguments.statements[0]).toContain('CREATE TABLE');
        });
    });

    describe('auth', () => {
        it('sends Authorization header when authToken is provided', async () => {
            const mockFetch = createMockFetch();
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                authToken: 'sbp_my_secret_token',
                fetchFn: mockFetch,
            });

            await client.listTables();

            const callHeaders = mockFetch.mock.calls[0][1].headers;
            expect(callHeaders['Authorization']).toBe('Bearer sbp_my_secret_token');
        });
    });

    describe('close', () => {
        it('does not throw', async () => {
            const client = createSupabaseClient({
                mcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
                fetchFn: createMockFetch(),
            });
            await expect(client.close()).resolves.not.toThrow();
        });
    });
});
