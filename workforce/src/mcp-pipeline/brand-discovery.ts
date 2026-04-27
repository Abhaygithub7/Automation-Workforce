// src/mcp-pipeline/brand-discovery.ts — Phase 1: Knowledge Retrieval
import type { BrandDna } from './session.js';
import type { OpenRouterProvider } from './openrouter.js';
import type { PipelineLogger } from './logger.js';
import type { McpClient } from './mcp-clients.js';
import type { SupabaseRomClient } from './supabase-client.js';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// --- Types ---

export interface BrandDiscoveryDeps {
    provider: Pick<OpenRouterProvider, 'complete'>;
    firecrawl: McpClient & {
        search: (q: string) => Promise<unknown[]>;
        scrape: (url: string) => Promise<unknown>;
    };
    logger: Pick<PipelineLogger, 'info' | 'warn' | 'success' | 'error'>;
    supabase?: SupabaseRomClient;
}

// --- Caching ---

function domainToSlug(domain: string): string {
    return domain.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

export async function loadCachedBrandDna(cacheDir: string, domain: string): Promise<BrandDna | null> {
    try {
        const filePath = join(cacheDir, domainToSlug(domain), 'brand-dna.json');
        if (!existsSync(filePath)) return null;
        const raw = readFileSync(filePath, 'utf-8');
        return JSON.parse(raw) as BrandDna;
    } catch {
        return null;
    }
}

export async function saveBrandDnaCache(cacheDir: string, domain: string, brandDna: BrandDna): Promise<void> {
    const dir = join(cacheDir, domainToSlug(domain));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'brand-dna.json'), JSON.stringify(brandDna, null, 2), 'utf-8');
}

// --- Scraping ---

async function scrapePages(domain: string, deps: BrandDiscoveryDeps): Promise<{ content: string; blogCount: number }> {
    const { firecrawl, logger } = deps;
    const results: string[] = [];

    // Opt 1: Scrape homepage first (primary source) — cap at 3K chars
    try {
        logger.info('BRAND-DISCOVERY', `Scraping https://${domain}`);
        const page = await firecrawl.scrape(`https://${domain}`) as { content?: string };
        const content = typeof page === 'string' ? page : page?.content ?? '';
        if (content) {
            results.push(`--- HOMEPAGE ---\n${content.slice(0, 3000)}`);
        }
    } catch (err) {
        logger.warn('BRAND-DISCOVERY', `Failed to scrape homepage: ${(err as Error).message}`);
    }

    // Only scrape /about if homepage gave < 500 chars (fallback)
    if (results.join('').length < 500) {
        try {
            logger.info('BRAND-DISCOVERY', `Scraping https://${domain}/about (fallback)`);
            const page = await firecrawl.scrape(`https://${domain}/about`) as { content?: string };
            const content = typeof page === 'string' ? page : page?.content ?? '';
            if (content) {
                results.push(`--- ABOUT ---\n${content.slice(0, 2000)}`);
            }
        } catch (err) {
            logger.warn('BRAND-DISCOVERY', `Failed to scrape /about: ${(err as Error).message}`);
        }
    }

    // ROM: Check Supabase DB for existing blog inventory first
    let blogCount = 0;
    if (deps.supabase?.isAvailable()) {
        try {
            logger.info('BRAND-DISCOVERY', `Querying Supabase ROM for blogs on ${domain}`);
            const dbBlogs = await deps.supabase.getBlogsByDomain(domain);
            if (dbBlogs.length > 0) {
                blogCount = dbBlogs.length;
                const titles = dbBlogs.slice(0, 15).map(b => `${b.title}${b.description ? ': ' + b.description.slice(0, 80) : ''}`).join('\n');
                results.push(`--- EXISTING BLOGS (${dbBlogs.length} from DB) ---\n${titles}`);
                logger.success('BRAND-DISCOVERY', `Found ${dbBlogs.length} blogs in Supabase ROM`);
            }
        } catch (err) {
            logger.warn('BRAND-DISCOVERY', `Supabase ROM query failed: ${(err as Error).message}`);
        }
    }

    // Fallback: search for blog titles via Firecrawl if DB had nothing
    if (blogCount === 0) {
        try {
            logger.info('BRAND-DISCOVERY', `Searching site:${domain} for blog titles`);
            const blogResults = await firecrawl.search(`site:${domain} blog`) as any[];
            if (blogResults.length > 0) {
                const titles = blogResults.slice(0, 10).map((r: any) => r.title || r.url || '').join('\n');
                results.push(`--- BLOG TITLES ---\n${titles}`);
            }
        } catch (err) {
            logger.warn('BRAND-DISCOVERY', `Blog search failed: ${(err as Error).message}`);
        }
    }

    return { content: results.join('\n\n'), blogCount };
}

// --- LLM Extraction ---

async function extractBrandDna(
    domain: string,
    scrapedContent: string,
    deps: BrandDiscoveryDeps,
): Promise<BrandDna> {
    const { provider, logger } = deps;

    const extractionPrompt = `You are a Brand Analyst. Analyze the following website content and extract a complete Brand DNA profile.

**Website content from ${domain}:**
${scrapedContent}

**Return a JSON object with EXACTLY this structure (no markdown, no code fence, just raw JSON):**
{
  "brandName": "The company/brand name",
  "domain": "${domain}",
  "positioning": "One-sentence positioning statement",
  "competitiveAdvantage": ["advantage 1", "advantage 2"],
  "brandVoice": "Description of brand tone and voice",
  "icps": ["ICP role 1", "ICP role 2"],
  "pastBlogTopics": ["existing blog topic 1", "existing blog topic 2"],
  "keywordOpportunities": []
}

If you cannot determine a field, use a reasonable default. Do NOT wrap in markdown code fences.`;

    logger.info('BRAND-DISCOVERY', 'Extracting Brand DNA via LLM analysis');

    // Opt 4: Use tier 3 (cheapest) for structured JSON extraction
    const result = await provider.complete({
        tier: 3,
        systemPrompt: 'You are a Brand Analyst. Extract structured brand information from website content. Return only valid JSON.',
        userPrompt: extractionPrompt,
    });

    try {
        // Try to parse the LLM response as JSON
        let content = result.content.trim();
        // Strip markdown code fences if present
        if (content.startsWith('```')) {
            content = content.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
        }
        const parsed = JSON.parse(content) as BrandDna;
        // Ensure domain is correct
        parsed.domain = domain;
        return parsed;
    } catch {
        logger.warn('BRAND-DISCOVERY', 'LLM returned non-JSON response, using minimal Brand DNA');
        return {
            brandName: domain.split('.')[0],
            domain,
            positioning: result.content.slice(0, 200),
            competitiveAdvantage: [],
            brandVoice: 'Professional',
            icps: [],
            pastBlogTopics: [],
            keywordOpportunities: [],
        };
    }
}

// --- Main Discovery Function ---

export async function discoverBrandDna(
    domain: string,
    deps: BrandDiscoveryDeps,
): Promise<BrandDna> {
    const { logger } = deps;

    logger.info('BRAND-DISCOVERY', `Starting Brand DNA discovery for ${domain}`);

    // Step 1: Scrape the domain + query Supabase ROM
    const scraped = await scrapePages(domain, deps);

    if (!scraped.content) {
        logger.warn('BRAND-DISCOVERY', 'No content scraped, returning minimal Brand DNA');
        return {
            brandName: domain.split('.')[0],
            domain,
            positioning: 'Unknown',
            competitiveAdvantage: [],
            brandVoice: 'Professional',
            icps: [],
            pastBlogTopics: [],
            keywordOpportunities: [],
            blogCount: 0,
        };
    }

    // Step 2: Extract Brand DNA via LLM
    const brandDna = await extractBrandDna(domain, scraped.content, deps);
    brandDna.blogCount = scraped.blogCount;

    logger.success('BRAND-DISCOVERY', `Brand DNA extracted: ${brandDna.brandName} — ${brandDna.positioning.slice(0, 60)}...`);

    return brandDna;
}
