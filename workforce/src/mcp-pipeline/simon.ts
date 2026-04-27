// src/mcp-pipeline/simon.ts
import { createDebateSession, transitionStatus, appendCritique, type DebateSession } from './session.js';
import { getAgent } from './agents.js';
import { runDebateRound } from './debate.js';
import { discoverBrandDna, loadCachedBrandDna, saveBrandDnaCache } from './brand-discovery.js';
import { brandContextFor } from './brand-context.js';
import type { OpenRouterProvider, CompletionResult } from './openrouter.js';
import type { PipelineLogger } from './logger.js';
import type { McpClient } from './mcp-clients.js';
import { markdownToHtml, generateSeoMeta, buildHtmlPage } from './hugo.js';
import { createSupabaseClient } from './supabase-client.js';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_QA_ITERATIONS = 3;

// --- Types ---

export interface PipelineDeps {
    provider: Pick<OpenRouterProvider, 'complete'>;
    firecrawl: McpClient & {
        search: (q: string) => Promise<unknown[]>;
        scrape: (url: string) => Promise<unknown>;
    };
    logger: Pick<PipelineLogger, 'info' | 'warn' | 'success' | 'error'>;
}

export interface PipelineInput {
    topic: string;
    targetIcp: string;
    companyDomain?: string;
    refreshBrand?: boolean;
    supabaseMcpUrl?: string;
    deps: PipelineDeps;
}

export interface PipelineResult {
    session: DebateSession;
}

// --- Prompt loading ---

function loadPrompt(agentId: string): string {
    // Map agent IDs to prompt file names
    const promptFiles: Record<string, string> = {
        simon: 'SIMON.md',
        rema: 'REMA 2026-02-23.md',
        tora: 'TORA 2026-02-23.md',
        publo: 'PUBLO 2026-02-23.md',
        kera: 'KERA 2026-02-23.md',
        cora: 'CORA 2026-02-23.md',
        cocr: 'COCR Feb 23 2026.md',
        draftr: 'Draft 2026-02-23.md',
        bloco: 'Bloco (1).md',
        hugo: 'HUGO 2026-02-23.md',
    };

    const fileName = promptFiles[agentId];
    if (!fileName) return `You are ${agentId.toUpperCase()}.`;

    try {
        const promptsDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../prompts');
        return readFileSync(resolve(promptsDir, fileName), 'utf-8');
    } catch {
        return `You are ${agentId.toUpperCase()}, a specialized AI agent.`;
    }
}

// --- Agent invocation helper ---

const MAX_RETRIES = 2;

export async function invokeAgent(
    deps: PipelineDeps,
    agentId: string,
    userPrompt: string,
): Promise<string> {
    const agent = getAgent(agentId);
    const systemPrompt = loadPrompt(agentId);

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const result = await deps.provider.complete({
                tier: agent.tier,
                systemPrompt,
                userPrompt,
            });
            return result.content;
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (attempt < MAX_RETRIES) {
                deps.logger.warn(agentId.toUpperCase(), `Retry ${attempt}/${MAX_RETRIES}: ${msg}`);
                await new Promise(r => setTimeout(r, 1000 * attempt)); // backoff
            } else {
                deps.logger.error(agentId.toUpperCase(), `Failed after ${MAX_RETRIES} attempts: ${msg}`);
                throw new Error(`Agent ${agentId} failed: ${msg}`);
            }
        }
    }
    throw new Error(`Agent ${agentId} failed: exhausted retries`);
}

// --- Phase 1: Research ---

async function runResearchPhase(
    session: DebateSession,
    deps: PipelineDeps,
): Promise<{ session: DebateSession; researchContent: string }> {
    const { logger, firecrawl } = deps;

    // Step 1: Gather raw SERP intelligence via Firecrawl
    logger.info('SERP', 'Gathering SERP intelligence for the debate');
    const searchResults = await (firecrawl as any).search(session.topic);
    if (searchResults.length === 0) {
        logger.warn('SERP', 'Search returned 0 results — pipeline may produce lower quality output');
    }
    // Opt 2: Compress search context to top-5 title+URL format
    const searchMarkdown = searchResults.slice(0, 5).map((r: any, i: number) =>
        `${i + 1}. ${r.title} [${r.url}]`
    ).join('\n');

    // Inject brand context if available (Opt 5: selective injection)
    const brandCtx = session.brandDna
        ? `\n\nBrand Context:\n${brandContextFor('tora', session.brandDna)}`
        : '';
    const debateContext = `Research topic: ${session.topic}\n\nSearch Results:\n${searchMarkdown}${brandCtx}`;
    const debateResult = await runDebateRound(
        session.topic,
        session.targetIcp,
        debateContext,
        deps
    );

    // Save debate logs
    for (const log of debateResult.logs) {
        const agentName = log.split(']')[0].replace('[', '');
        const message = log.includes(']:\n') ? log.split(']:\n')[1] : log;
        logger.info(agentName, message.trim());
    }

    const { lockedResolution } = debateResult;

    // The locked resolution becomes the strategic brief for the writers
    const updatedSession: DebateSession = transitionStatus(session, 'debating');
    updatedSession.researchPackage = {
        topic: session.topic,
        keywords: lockedResolution,
        internalLinks: 'TBD',
        externalLinks: 'TBD',
        competitors: 'TBD',
        cannibalizationRisk: 'LOW',
    };

    return { session: updatedSession, researchContent: lockedResolution };
}

// --- Phase 2-3: Content Creation ---

async function runContentCreation(
    session: DebateSession,
    researchContent: string,
    deps: PipelineDeps,
    iteration: number,
): Promise<{ session: DebateSession; draft: string }> {
    const { logger } = deps;

    // COCR coordinates content creation
    logger.info('COCR', `Coordinating content creation`, { iteration });
    const cocrBrief = `Research Package:\n${researchContent}\n\nTopic: ${session.topic}\nTarget ICP: ${session.targetIcp}${session.critiqueLog.length > 0
        ? `\n\nPrevious critique feedback:\n${session.critiqueLog.map(c => c.reasons.join(', ')).join('\n')}`
        : ''
        }`;
    const cocrOutput = await invokeAgent(deps, 'cocr', cocrBrief);

    // DRAFTR writes the skeleton — receives COCR's content brief
    logger.info('DRAFTR', 'Writing initial draft skeleton', { iteration });
    const draftrContext = `Content Brief from COCR:\n${cocrOutput}\n\n${cocrBrief}\n\nWrite a 600-800 word blog draft.`;
    const skeleton = await invokeAgent(deps, 'draftr', draftrContext);
    logger.info('DRAFTR', 'Draft skeleton complete', { iteration });

    // BLOCO expands the skeleton to 1500-2000 words
    logger.info('BLOCO', 'Expanding draft to full-length blog', { iteration });
    const blocoContext = `You are BLOCO. Expand this draft from ~800 words to 1500-2000 words.

IMPORTANT RULES:
1. Execute every [BLOCO ACTION: ...] directive in the draft. Remove the [BLOCO ACTION] tags after executing them.
2. Keep DRAFTR's H2 headings and original text — add depth, not replace.
3. Add data, statistics, actionable frameworks, and ICP-specific examples.
4. Do NOT add generic filler. Every paragraph must provide value.
5. Output ONLY the expanded blog in Markdown. No meta-commentary.

Target ICP: ${session.targetIcp}
Topic: ${session.topic}

Research Package:
${researchContent}

DRAFTR Skeleton to Expand:
${skeleton}`;
    const draft = await invokeAgent(deps, 'bloco', blocoContext);
    logger.info('BLOCO', 'Expansion complete', { iteration });

    const updatedSession: DebateSession = { ...session, currentDraft: draft };
    return { session: updatedSession, draft };
}

// --- Phase 4: SIMON QA Gate ---

export function parseQaResult(simonResponse: string): { passed: boolean; reasons: string[] } {
    const lower = simonResponse.toLowerCase();

    // Explicit FAIL signals take priority
    const hasExplicitFail =
        lower.includes('verdict: fail') ||
        lower.includes('status:** fail') ||
        lower.includes('needs revision') ||
        lower.includes('needs improvement');

    // Pass signals — broad detection for free-model LLMs
    const hasPassSignal =
        simonResponse.includes('PASS') ||
        lower.includes('verdict: pass') ||
        lower.includes('approved') ||
        lower.includes('meets criteria') ||
        lower.includes('meets all') ||
        lower.includes('ready for publishing') ||
        lower.includes('no issues found') ||
        lower.includes('no issues');

    const passed = hasPassSignal && !hasExplicitFail;
    const reasons: string[] = [];

    if (!passed) {
        // Extract issues from the response
        const issueMatch = simonResponse.match(/\*\*Issues?:\*\*\s*(.+)/);
        if (issueMatch) {
            reasons.push(...issueMatch[1].split('.').map(s => s.trim()).filter(Boolean));
        } else {
            reasons.push('QA review failed');
        }
    }

    return { passed, reasons };
}

// --- Main Pipeline ---

export async function runPipeline(input: PipelineInput): Promise<PipelineResult> {
    const { topic, targetIcp, companyDomain, refreshBrand, supabaseMcpUrl, deps } = input;
    const { logger } = deps;

    // Create session
    let session = createDebateSession({ topic, targetIcp, companyDomain });
    logger.info('SIMON', `Pipeline started for topic: "${topic}"`);

    // Phase 1: Knowledge Retrieval (Brand DNA Discovery)
    if (companyDomain) {
        session = transitionStatus(session, 'discovering');
        logger.info('SIMON', `Phase 1: Discovering Brand DNA for ${companyDomain}`);

        const cacheDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../knowledge/clients');

        // Check cache first (unless --refresh)
        let brandDna = refreshBrand ? null : await loadCachedBrandDna(cacheDir, companyDomain);

        if (brandDna) {
            logger.info('BRAND-DISCOVERY', `Loaded cached Brand DNA for ${companyDomain}`);
        } else {
            // Create Supabase MCP client for ROM (if URL provided)
            const supabase = supabaseMcpUrl
                ? createSupabaseClient({ mcpUrl: supabaseMcpUrl })
                : undefined;

            try {
                brandDna = await discoverBrandDna(companyDomain, { ...deps, supabase });
                await saveBrandDnaCache(cacheDir, companyDomain, brandDna);
                logger.success('BRAND-DISCOVERY', `Brand DNA cached for ${companyDomain}`);
            } finally {
                // Cleanup MCP client
                if (supabase) await supabase.close();
            }
        }

        session = { ...session, brandDna };
    }

    // Phase 2: Research (Debate Engine)
    session = transitionStatus(session, 'researching');
    const { session: researchedSession, researchContent } = await runResearchPhase(session, deps);
    session = researchedSession;

    // Phase 2-3: Content Creation + Phase 4: QA loop
    session = transitionStatus(session, 'creating');

    for (let iteration = 1; iteration <= MAX_QA_ITERATIONS; iteration++) {
        // Create content
        const { session: draftSession, draft } = await runContentCreation(
            session,
            researchContent,
            deps,
            iteration,
        );
        session = transitionStatus(draftSession, 'expanding');

        // SIMON QA review
        session = transitionStatus(session, 'reviewing');
        logger.info('SIMON', `QA review — iteration ${iteration}`, { iteration });

        const qaPrompt = `Review this blog draft against these QA criteria:
1. Has a clear structure with introduction, body sections, and conclusion
2. Is relevant to the topic and target ICP
3. Is at least 300 words
4. Contains actionable insights

Draft to review:
${draft}

You MUST end your review with exactly one of these verdicts:
**VERDICT: PASS** — if the draft meets the criteria
**VERDICT: FAIL** — if the draft needs improvement, followed by **Issues:** listing specific problems`;
        const qaResponse = await invokeAgent(deps, 'simon', qaPrompt);
        const qaResult = parseQaResult(qaResponse);

        session = appendCritique(session, {
            passed: qaResult.passed,
            reasons: qaResult.reasons,
        });

        if (qaResult.passed) {
            // Phase 5: HUGO — HTML/SEO structuring
            session = transitionStatus(session, 'structuring');
            logger.info('HUGO', 'Structuring HTML + SEO', { iteration });

            const html = markdownToHtml(draft);
            const seoMeta = generateSeoMeta(draft, session.targetIcp);
            const page = buildHtmlPage(html, seoMeta);

            session = { ...session, htmlOutput: page.html };
            session = transitionStatus(session, 'approved');
            logger.success('SIMON', `QA PASS — Draft approved on iteration ${iteration}`, { iteration });
            logger.success('HUGO', `HTML page generated: /${page.slug}`, { iteration });
            return { session };
        }

        logger.warn('SIMON', `QA FAIL — ${qaResult.reasons.join('; ')}`, { iteration });

        // Go back to creating for next iteration
        if (iteration < MAX_QA_ITERATIONS) {
            session = transitionStatus(session, 'creating');
        }
    }

    // Exhausted all iterations
    session = transitionStatus(session, 'failed');
    logger.error('SIMON', `Pipeline failed after ${MAX_QA_ITERATIONS} QA iterations`);

    return { session };
}
