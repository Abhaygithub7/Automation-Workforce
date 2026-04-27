// tests/mcp-pipeline/simon.test.ts
import { describe, it, expect } from 'vitest';
import {
    runPipeline,
    type PipelineDeps,
} from '../../src/mcp-pipeline/simon.js';
import type { CompletionResult } from '../../src/mcp-pipeline/openrouter.js';
import { createFakeFirecrawlClient } from '../../src/mcp-pipeline/mcp-clients.js';

// Helper: build a mock LLM that returns scripted responses per agent
function createScriptedProvider(scripts: Record<string, string | string[]>) {
    const callCounts: Record<string, number> = {};
    return {
        complete: async (req: { tier: 1 | 2 | 3; systemPrompt: string; userPrompt: string }) => {
            // Match agent identity precisely — real prompts reference other agents
            // (e.g., REMA's prompt says "report to SIMON"), so we match the identity heading
            const identityPatterns: [string, RegExp][] = [
                ['simon', /You are \*?\*?SIMON\*?\*?/i],
                ['rema', /You are \*?\*?REMA\*?\*?/i],
                ['tora', /You are \*?\*?TORA\*?\*?/i],
                ['publo', /You are \*?\*?PUBLO\*?\*?/i],
                ['kera', /You are \*?\*?KERA\*?\*?/i],
                ['cora', /You are \*?\*?CORA\*?\*?/i],
                ['cocr', /You are \*?\*?COCR\*?\*?/i],
                ['draftr', /You are \*?\*?DRAFTR\*?\*?/i],
                ['bloco', /You are \*?\*?BLOCO\*?\*?/i],
                ['hugo', /You are \*?\*?HUGO\*?\*?/i],
            ];

            let key = 'unknown';
            for (const [name, pattern] of identityPatterns) {
                if (pattern.test(req.systemPrompt) || pattern.test(req.userPrompt)) {
                    key = name;
                    break;
                }
            }

            callCounts[key] = (callCounts[key] || 0) + 1;

            const script = scripts[key];
            let content: string;
            if (Array.isArray(script)) {
                content = script[callCounts[key] - 1] ?? script[script.length - 1];
            } else {
                content = script ?? `Default response from ${key}`;
            }
            return { content } as CompletionResult;
        },
        callCounts,
    };
}

describe('runPipeline', () => {
    it('runs the full pipeline and produces an approved session', async () => {
        const provider = createScriptedProvider({
            tora: '# TORA Report\n**Topic:** AI Video Commerce\n**Angles:** Data-driven, contrarian',
            publo: '# PUBLO Report\n**Risk Level:** LOW\n**Analysis:** No conflicts found.',
            kera: '# KERA Report\n| Keyword | SV | Intent |\n|---|---|---|\n| ai video commerce | 1200 | Informational |',
            cora: '# CORA Report\n## Competitors\n### Competitor 1\n**Gaps:** Missing FAQ section',
            rema: '### Research Phase Results\n**Topic:** AI Video Commerce\n**Keywords:** ai video commerce',
            cocr: '# COCR Report\n**Status:** Ready\n**Word Count:** 750',
            draftr: '# Blog Draft Skeleton\n## Introduction\nAI is transforming video commerce...\n[BLOCO ACTION: Expand intro]\n## Key Trends\nThe market is growing rapidly.',
            bloco: '# Expanded Blog\n## Introduction\nAI is fundamentally transforming video commerce across every industry...\n## Key Trends\nThe market is growing at 34% CAGR with significant enterprise adoption.',
            simon: [
                // First call: SIMON reviewing research → approve
                'APPROVED. Research package is comprehensive. Proceed to content creation.',
                // Second call: SIMON QA reviewing draft → PASS
                '## QA Review\n**Status:** ✅ PASS\nAll criteria met. Blog is ready.',
            ],
        });

        const logOutput: string[] = [];

        const deps: PipelineDeps = {
            provider: provider,
            firecrawl: createFakeFirecrawlClient(),
            logger: {
                info: (_a: string, msg: string) => logOutput.push(msg),
                warn: (_a: string, msg: string) => logOutput.push(msg),
                success: (_a: string, msg: string) => logOutput.push(msg),
                error: (_a: string, msg: string) => logOutput.push(msg),
            },
        };

        const result = await runPipeline({
            topic: 'AI video commerce',
            targetIcp: 'CMOs',
            deps,
        });

        expect(result.session.status).toBe('approved');
        expect(result.session.currentDraft).toBeDefined();
        expect(result.session.currentDraft!.length).toBeGreaterThan(0);
        expect(result.session.researchPackage).toBeDefined();
    });

    it('retries when SIMON QA returns FAIL, then passes on second attempt', async () => {
        const provider = createScriptedProvider({
            tora: 'Topic research data',
            publo: 'LOW risk',
            kera: 'Keyword data',
            cora: 'Competitor data',
            rema: 'Research package compiled',
            cocr: '# Content ready',
            draftr: [
                'First draft skeleton — [BLOCO ACTION: add PLG angle]',
                'Second draft skeleton — PLG angle instructions included',
            ],
            bloco: [
                'First expanded draft — missing PLG angle',
                'Second expanded draft — PLG angle included, product mention added',
            ],
            simon: [
                '[DECISION LOCKED] Proceed.',
                // First QA: FAIL
                '## QA Review\n**Status:** FAIL\n**Issues:** Missing PLG angle. No product mention in sections 2-3.',
                // Second QA: PASS
                '## QA Review\n**Status:** ✅ PASS\nAll issues resolved.',
            ],
        });

        const deps: PipelineDeps = {
            provider: provider,
            firecrawl: createFakeFirecrawlClient(),
            logger: {
                info: () => { },
                warn: () => { },
                success: () => { },
                error: () => { },
            },
        };

        const result = await runPipeline({
            topic: 'test topic',
            targetIcp: 'test ICP',
            deps,
        });

        expect(result.session.status).toBe('approved');
        expect(result.session.iterationCount).toBe(2);
        expect(result.session.critiqueLog).toHaveLength(2);
        expect(result.session.critiqueLog[0].passed).toBe(false);
        expect(result.session.critiqueLog[1].passed).toBe(true);
    });

    it('marks session as failed after 3 iterations of FAIL', async () => {
        const provider = createScriptedProvider({
            tora: 'data', publo: 'LOW', kera: 'keywords', cora: 'competitors',
            rema: 'research', cocr: 'content',
            draftr: 'Draft skeleton that always fails QA',
            bloco: 'Expanded draft that always fails QA',
            simon: [
                '[DECISION LOCKED]',
                '## QA Review\n**Status:** FAIL\n**Issues:** Issue 1',
                '## QA Review\n**Status:** FAIL\n**Issues:** Issue 2',
                '## QA Review\n**Status:** FAIL\n**Issues:** Issue 3',
            ],
        });

        const deps: PipelineDeps = {
            provider: provider,
            firecrawl: createFakeFirecrawlClient(),
            logger: { info: () => { }, warn: () => { }, success: () => { }, error: () => { } },
        };

        const result = await runPipeline({
            topic: 'test',
            targetIcp: 'test',
            deps,
        });

        expect(result.session.status).toBe('failed');
        expect(result.session.iterationCount).toBe(3);
        expect(result.session.critiqueLog).toHaveLength(3);
        expect(result.session.critiqueLog.every(c => !c.passed)).toBe(true);
    });

    it('logs agent activity throughout the pipeline', async () => {
        const logMessages: string[] = [];
        const provider = createScriptedProvider({
            tora: 'data', publo: 'LOW', kera: 'keywords', cora: 'competitors',
            rema: 'research', cocr: 'content', draftr: 'draft',
            simon: ['APPROVED.', '## QA Review\n**Status:** ✅ PASS'],
        });

        const deps: PipelineDeps = {
            provider: provider,
            firecrawl: createFakeFirecrawlClient(),
            logger: {
                info: (_a: string, msg: string) => logMessages.push(msg),
                warn: (_a: string, msg: string) => logMessages.push(msg),
                success: (_a: string, msg: string) => logMessages.push(msg),
                error: (_a: string, msg: string) => logMessages.push(msg),
            },
        };

        await runPipeline({ topic: 'test', targetIcp: 'test', deps });

        expect(logMessages.length).toBeGreaterThan(5);
    });

    it('accepts supabaseMcpUrl in pipeline input for Phase 1 ROM', async () => {
        const logMessages: string[] = [];
        const provider = createScriptedProvider({
            tora: 'data', publo: 'LOW', kera: 'keywords', cora: 'competitors',
            rema: 'research', cocr: 'content', draftr: 'draft', bloco: 'expanded',
            simon: ['APPROVED.', '## QA Review\n**Status:** ✅ PASS'],
        });

        const deps: PipelineDeps = {
            provider: provider,
            firecrawl: createFakeFirecrawlClient(),
            logger: {
                info: (_a: string, msg: string) => logMessages.push(msg),
                warn: (_a: string, msg: string) => logMessages.push(msg),
                success: (_a: string, msg: string) => logMessages.push(msg),
                error: (_a: string, msg: string) => logMessages.push(msg),
            },
        };

        // Phase 1 wiring: pipeline accepts supabaseMcpUrl
        const result = await runPipeline({
            topic: 'AI video commerce',
            targetIcp: 'CMOs',
            companyDomain: 'vyrill.com',
            supabaseMcpUrl: 'https://mcp.supabase.com/mcp?project_ref=test',
            deps,
        });

        // Should complete (brand discovery may fail gracefully but pipeline continues)
        expect(['approved', 'failed']).toContain(result.session.status);
        // Should have attempted brand discovery
        const brandLogs = logMessages.filter(m => m.includes('Brand DNA') || m.includes('brand') || m.includes('Phase 1'));
        expect(brandLogs.length).toBeGreaterThan(0);
    });
});

