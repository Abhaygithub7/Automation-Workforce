// src/mcp-pipeline/ahrefs.ts — Ahrefs API v3 client with graceful degradation
import type { KeywordData } from './session.js';

// --- Types ---

export interface AhrefsClient {
    isAvailable(): boolean;
    getKeywordMetrics(keywords: string[]): Promise<KeywordData[]>;
    getOrganicKeywords(domain: string): Promise<KeywordData[]>;
}

type FetchFn = typeof globalThis.fetch;

const AHREFS_BASE_URL = 'https://api.ahrefs.com/v3';

// --- Client Factory ---

export function createAhrefsClient(
    apiKey: string,
    fetchFn?: FetchFn,
): AhrefsClient {
    const _fetch = fetchFn ?? globalThis.fetch;

    return {
        isAvailable(): boolean {
            return !!apiKey && apiKey.length > 0;
        },

        async getKeywordMetrics(keywords: string[]): Promise<KeywordData[]> {
            if (!this.isAvailable()) return [];

            try {
                const response = await _fetch(
                    `${AHREFS_BASE_URL}/keywords-explorer/google/keyword-metrics`,
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ keywords, country: 'us' }),
                    },
                );

                if (!response.ok) {
                    return [];
                }

                const data = await response.json() as {
                    keywords: Array<{
                        keyword: string;
                        volume: number;
                        difficulty: number;
                        intent: string;
                    }>;
                };

                return (data.keywords ?? []).map(k => ({
                    keyword: k.keyword,
                    volume: k.volume ?? 0,
                    difficulty: k.difficulty ?? 0,
                    intent: k.intent ?? 'unknown',
                }));
            } catch {
                return [];
            }
        },

        async getOrganicKeywords(domain: string): Promise<KeywordData[]> {
            if (!this.isAvailable()) return [];

            try {
                const response = await _fetch(
                    `${AHREFS_BASE_URL}/site-explorer/organic-keywords?target=${encodeURIComponent(domain)}&country=us&limit=20`,
                    {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                        },
                    },
                );

                if (!response.ok) {
                    return [];
                }

                const data = await response.json() as {
                    keywords: Array<{
                        keyword: string;
                        volume: number;
                        difficulty: number;
                        intent: string;
                    }>;
                };

                return (data.keywords ?? []).map(k => ({
                    keyword: k.keyword,
                    volume: k.volume ?? 0,
                    difficulty: k.difficulty ?? 0,
                    intent: k.intent ?? 'unknown',
                }));
            } catch {
                return [];
            }
        },
    };
}
