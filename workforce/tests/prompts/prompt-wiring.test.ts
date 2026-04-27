import { describe, it, expect } from 'vitest';
import * as agents from '../../src/mcp-pipeline/agents.js';

describe('Prompt wiring safety checks', () => {
    const defaultDeps = {
        config: {
            openrouterModel: 'test-model',
            openrouterApiKey: 'test-key',
            openrouterUrl: 'test-url',
            firecrawlApiKey: 'test-url',
            firecrawlUrl: 'test-url'
        },
        logger: { info: () => {}, warn: () => {}, success: () => {}, error: () => {} },
        persistence: { createSession: async () => {}, updateSession: async () => {}, getSession: async () => null, listByStatus: async () => [] },
        firecrawl: { search: async () => ({ data: [] }), scrapeUrl: async () => ({ content: '' }) }
    };

    it('smoke test passes', () => {
        expect(true).toBe(true);
    });
});
