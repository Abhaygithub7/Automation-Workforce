// tests/mcp-pipeline/brand-context.test.ts — TDD for selective Brand DNA injection
import { describe, it, expect } from 'vitest';
import { brandContextFor } from '../../src/mcp-pipeline/brand-context.js';
import type { BrandDna } from '../../src/mcp-pipeline/session.js';

const testBrandDna: BrandDna = {
    brandName: 'Vyrill',
    domain: 'vyrill.com',
    positioning: 'AI-powered video commerce platform',
    competitiveAdvantage: ['All-in-one UGC solution', 'Patented AI technology'],
    brandVoice: 'Professional, approachable, data-driven',
    icps: ['VP Marketing', 'CMO', 'Head of Growth'],
    pastBlogTopics: ['UGC trends', 'Video commerce ROI'],
    keywordOpportunities: [
        { keyword: 'ugc platform', volume: 3200, difficulty: 35, intent: 'commercial' },
        { keyword: 'video commerce', volume: 1800, difficulty: 42, intent: 'informational' },
    ],
};

describe('brandContextFor', () => {
    it('returns keyword-focused context for research agents (tora, kera, cora)', () => {
        for (const agent of ['tora', 'kera', 'cora']) {
            const ctx = brandContextFor(agent, testBrandDna);
            expect(ctx).toContain('Vyrill');
            expect(ctx).toContain('vyrill.com');
            expect(ctx).toContain('ugc platform');
            // Should NOT contain brand voice (that's for writers)
            expect(ctx).not.toContain('approachable');
        }
    });

    it('returns voice+positioning context for writer agents (draftr, bloco)', () => {
        for (const agent of ['draftr', 'bloco']) {
            const ctx = brandContextFor(agent, testBrandDna);
            expect(ctx).toContain('Professional, approachable');
            expect(ctx).toContain('AI-powered video commerce');
            expect(ctx).toContain('VP Marketing');
            // Should NOT contain keyword volumes
            expect(ctx).not.toContain('3200');
        }
    });

    it('returns positioning+advantages for QA agents (simon)', () => {
        const ctx = brandContextFor('simon', testBrandDna);
        expect(ctx).toContain('AI-powered video commerce');
        expect(ctx).toContain('All-in-one UGC solution');
        // Should NOT contain keyword data
        expect(ctx).not.toContain('ugc platform');
    });

    it('returns empty string for unknown agents', () => {
        expect(brandContextFor('unknown_agent', testBrandDna)).toBe('');
    });

    it('keeps context under 300 chars for research agents', () => {
        const ctx = brandContextFor('tora', testBrandDna);
        expect(ctx.length).toBeLessThan(300);
    });

    it('keeps context under 300 chars for writer agents', () => {
        const ctx = brandContextFor('draftr', testBrandDna);
        expect(ctx.length).toBeLessThan(300);
    });
});
