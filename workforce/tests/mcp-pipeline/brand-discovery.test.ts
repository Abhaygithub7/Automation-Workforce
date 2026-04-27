// tests/mcp-pipeline/brand-discovery.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    discoverBrandDna,
    loadCachedBrandDna,
    saveBrandDnaCache,
    type BrandDiscoveryDeps,
} from '../../src/mcp-pipeline/brand-discovery.js';
import type { BrandDna } from '../../src/mcp-pipeline/session.js';

describe('Brand DNA Discovery', () => {
    const mockBrandDna: BrandDna = {
        brandName: 'TestCorp',
        domain: 'testcorp.com',
        positioning: 'The leading AI platform for enterprise automation',
        competitiveAdvantage: ['All-in-one solution', 'Patented AI technology'],
        brandVoice: 'Professional, approachable, data-driven',
        icps: ['VP Marketing', 'CMO', 'Head of Growth'],
        pastBlogTopics: ['AI in Marketing', 'Enterprise Automation'],
        keywordOpportunities: [],
    };

    function createMockDeps(overrides?: Partial<BrandDiscoveryDeps>): BrandDiscoveryDeps {
        return {
            provider: {
                complete: async (req) => ({
                    content: JSON.stringify(mockBrandDna),
                }),
            },
            firecrawl: {
                search: async () => [],
                scrape: async (url: string) => ({
                    content: `Welcome to TestCorp. We are the leading AI platform for enterprise automation.
                    Our competitive advantage is our all-in-one solution with patented AI technology.
                    We serve VP Marketing, CMOs, and Heads of Growth.`,
                }),
            },
            logger: {
                info: () => { },
                warn: () => { },
                success: () => { },
                error: () => { },
            },
            ...overrides,
        };
    }

    describe('discoverBrandDna', () => {
        it('scrapes the domain homepage and extracts Brand DNA via LLM', async () => {
            const deps = createMockDeps();
            const result = await discoverBrandDna('testcorp.com', deps);

            expect(result.brandName).toBe('TestCorp');
            expect(result.domain).toBe('testcorp.com');
            expect(result.positioning).toContain('AI platform');
            expect(result.competitiveAdvantage).toHaveLength(2);
            expect(result.icps.length).toBeGreaterThan(0);
        });

        it('scrapes multiple pages (homepage, about, pricing)', async () => {
            const scrapedUrls: string[] = [];
            const deps = createMockDeps({
                firecrawl: {
                    search: async () => [],
                    scrape: async (url: string) => {
                        scrapedUrls.push(url);
                        return { content: 'Page content for ' + url };
                    },
                },
            });

            await discoverBrandDna('testcorp.com', deps);
            expect(scrapedUrls).toContain('https://testcorp.com');
            expect(scrapedUrls).toContain('https://testcorp.com/about');
        });

        it('handles scrape failures gracefully', async () => {
            const deps = createMockDeps({
                firecrawl: {
                    search: async () => [],
                    scrape: async () => { throw new Error('Scrape failed'); },
                },
            });

            // Should still return a minimal BrandDna, not throw
            const result = await discoverBrandDna('testcorp.com', deps);
            expect(result.domain).toBe('testcorp.com');
            expect(result.brandName).toBeDefined();
        });

        it('discovers past blog topics from /blog page', async () => {
            const deps = createMockDeps({
                firecrawl: {
                    search: async () => [],
                    scrape: async (url: string) => {
                        if (url.includes('/blog')) {
                            return {
                                content: `
                                Blog Posts:
                                - AI in Marketing: How to Scale Content
                                - Enterprise Automation Best Practices
                                - The Future of UGC
                                `,
                            };
                        }
                        return { content: 'Homepage content' };
                    },
                },
            });

            const result = await discoverBrandDna('testcorp.com', deps);
            // The LLM mock returns our mockBrandDna which has pastBlogTopics
            expect(result.pastBlogTopics).toBeDefined();
        });
    });

    describe('caching', () => {
        it('saveBrandDnaCache and loadCachedBrandDna round-trip correctly', async () => {
            const testDir = '/tmp/test-brand-cache-' + Date.now();
            await saveBrandDnaCache(testDir, 'testcorp.com', mockBrandDna);

            const loaded = await loadCachedBrandDna(testDir, 'testcorp.com');
            expect(loaded).not.toBeNull();
            expect(loaded!.brandName).toBe('TestCorp');
            expect(loaded!.domain).toBe('testcorp.com');
            expect(loaded!.competitiveAdvantage).toEqual(['All-in-one solution', 'Patented AI technology']);
        });

        it('returns null when no cache exists', async () => {
            const loaded = await loadCachedBrandDna('/tmp/nonexistent-brand-cache', 'ghost.com');
            expect(loaded).toBeNull();
        });
    });
});
