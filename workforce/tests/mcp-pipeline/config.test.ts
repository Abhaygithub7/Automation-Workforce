// tests/mcp-pipeline/config.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadConfig, type PipelineConfig } from '../../src/mcp-pipeline/config.js';

describe('loadConfig', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        process.env = { ...originalEnv };
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    it('loads OpenRouter config from environment', () => {
        process.env.OPENROUTER_API_KEY = 'sk-or-test-key';
        process.env.OPENROUTER_MODEL_TIER1 = 'model-tier1';
        process.env.OPENROUTER_MODEL_TIER2 = 'model-tier2';
        process.env.OPENROUTER_MODEL_TIER3 = 'model-tier3';

        const config = loadConfig();

        expect(config.openRouter.apiKey).toBe('sk-or-test-key');
        expect(config.openRouter.models.tier1).toBe('model-tier1');
        expect(config.openRouter.models.tier2).toBe('model-tier2');
        expect(config.openRouter.models.tier3).toBe('model-tier3');
    });

    it('uses default free models when tiers not specified', () => {
        process.env.OPENROUTER_API_KEY = 'sk-or-test-key';
        delete process.env.OPENROUTER_MODEL_TIER1;
        delete process.env.OPENROUTER_MODEL_TIER2;
        delete process.env.OPENROUTER_MODEL_TIER3;

        const config = loadConfig();

        expect(config.openRouter.models.tier1).toBe('stepfun/step-3.5-flash:free');
        expect(config.openRouter.models.tier2).toBe('stepfun/step-3.5-flash:free');
        expect(config.openRouter.models.tier3).toBe('stepfun/step-3.5-flash:free');
    });

    it('loads Firecrawl config from environment', () => {
        process.env.OPENROUTER_API_KEY = 'sk-or-test-key';
        process.env.FIRECRAWL_API_KEY = 'fc-test-key';

        const config = loadConfig();

        expect(config.firecrawl.apiKey).toBe('fc-test-key');
    });

    it('throws if OPENROUTER_API_KEY is missing', () => {
        delete process.env.OPENROUTER_API_KEY;

        expect(() => loadConfig()).toThrow('OPENROUTER_API_KEY');
    });

    it('allows optional Firecrawl key', () => {
        process.env.OPENROUTER_API_KEY = 'sk-or-key';
        delete process.env.FIRECRAWL_API_KEY;

        const config = loadConfig();

        expect(config.firecrawl.apiKey).toBe('');
    });
});
