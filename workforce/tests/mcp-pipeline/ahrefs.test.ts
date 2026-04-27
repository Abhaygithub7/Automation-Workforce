// tests/mcp-pipeline/ahrefs.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    createAhrefsClient,
    type AhrefsClient,
} from '../../src/mcp-pipeline/ahrefs.js';
import type { KeywordData } from '../../src/mcp-pipeline/session.js';

describe('Ahrefs API Client', () => {
    describe('createAhrefsClient', () => {
        it('returns a client with getKeywordMetrics and getOrganicKeywords methods', () => {
            const client = createAhrefsClient('test-key');
            expect(typeof client.getKeywordMetrics).toBe('function');
            expect(typeof client.getOrganicKeywords).toBe('function');
            expect(typeof client.isAvailable).toBe('function');
        });

        it('reports isAvailable=true when API key is provided', () => {
            const client = createAhrefsClient('test-key');
            expect(client.isAvailable()).toBe(true);
        });

        it('reports isAvailable=false when no API key is provided', () => {
            const client = createAhrefsClient('');
            expect(client.isAvailable()).toBe(false);
        });
    });

    describe('graceful degradation', () => {
        it('returns empty arrays when no API key is provided', async () => {
            const client = createAhrefsClient('');

            const keywords = await client.getKeywordMetrics(['ai marketing', 'seo tools']);
            expect(keywords).toEqual([]);

            const organic = await client.getOrganicKeywords('example.com');
            expect(organic).toEqual([]);
        });
    });

    describe('getKeywordMetrics', () => {
        it('parses keyword metrics from API response', async () => {
            const mockFetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    keywords: [
                        { keyword: 'ai marketing', volume: 12000, difficulty: 45, intent: 'informational' },
                        { keyword: 'seo tools', volume: 8500, difficulty: 60, intent: 'commercial' },
                    ],
                }),
            });

            const client = createAhrefsClient('test-key', mockFetch);
            const results = await client.getKeywordMetrics(['ai marketing', 'seo tools']);

            expect(results).toHaveLength(2);
            expect(results[0].keyword).toBe('ai marketing');
            expect(results[0].volume).toBe(12000);
            expect(results[0].difficulty).toBe(45);
            expect(results[1].keyword).toBe('seo tools');
        });

        it('handles API errors gracefully', async () => {
            const mockFetch = vi.fn().mockResolvedValue({
                ok: false,
                status: 403,
                statusText: 'Forbidden',
            });

            const client = createAhrefsClient('bad-key', mockFetch);
            const results = await client.getKeywordMetrics(['test']);
            expect(results).toEqual([]);
        });

        it('handles network errors gracefully', async () => {
            const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));

            const client = createAhrefsClient('test-key', mockFetch);
            const results = await client.getKeywordMetrics(['test']);
            expect(results).toEqual([]);
        });
    });

    describe('getOrganicKeywords', () => {
        it('parses organic keywords from API response', async () => {
            const mockFetch = vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    keywords: [
                        { keyword: 'ugc platform', volume: 3200, difficulty: 35, intent: 'commercial' },
                    ],
                }),
            });

            const client = createAhrefsClient('test-key', mockFetch);
            const results = await client.getOrganicKeywords('vyrill.com');

            expect(results).toHaveLength(1);
            expect(results[0].keyword).toBe('ugc platform');
        });
    });
});
