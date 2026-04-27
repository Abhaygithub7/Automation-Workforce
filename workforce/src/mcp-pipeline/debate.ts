// src/mcp-pipeline/debate.ts
import type { PipelineDeps } from './simon.js';
import { invokeAgent } from './simon.js';
import { getAgent } from './agents.js';

export interface DebateResult {
    lockedResolution: string;
    logs: string[];
}

/**
 * Runs the 4-step Structured Debate Engine (Propose -> Synthesize -> Critique -> Resolve).
 * This forces Tier-2 experts to debate SEO and keyword strategies instead of linearly accepting the first output.
 * 
 * @param topic The user's input topic
 * @param targetIcp The target audience
 * @param searchContext Raw SERP markdown data
 * @param deps The pipeline dependencies (logger, provider, etc.)
 */
export async function runDebateRound(
    topic: string,
    targetIcp: string,
    searchContext: string,
    deps: PipelineDeps
): Promise<DebateResult> {
    const { logger } = deps;
    const logs: string[] = [];

    // Log helper to track phase output
    const pushLog = (agentId: string, phase: string, content: string) => {
        const log = `[${agentId.toUpperCase()}] ${phase}:\n${content}\n`;
        logs.push(log);
    };

    logger.info('DEBATE', 'Starting Phase 2 Structured Debate Engine');

    // --- Step 1: PROPOSE (Parallel) ---
    // TORA, KERA, and CORA simultaneously look at the search data and propose overlapping angles.
    logger.info('DEBATE', 'Step 1/4: PROPOSE (Running TORA, KERA, CORA in parallel)');

    const proposePrompt = (agentRole: string) =>
        `You are participating in a structured debate for the topic: "${topic}". Target ICP: "${targetIcp}".\n` +
        `Your Role: ${agentRole}\n\n` +
        `Relevant Search Data:\n${searchContext.slice(0, 2000)}\n\n` +
        `Based ONLY on your specific role, pitch a keyword cluster and content angle. State 2 requirements and 1 risk. Do not try to do the other agents' jobs.`;

    const proposals = await Promise.all([
        invokeAgent(deps, 'tora', proposePrompt(getAgent('tora').role)),
        invokeAgent(deps, 'kera', proposePrompt(getAgent('kera').role)),
        invokeAgent(deps, 'cora', proposePrompt(getAgent('cora').role)),
    ]);

    pushLog('tora', 'Proposal', proposals[0]);
    pushLog('kera', 'Proposal', proposals[1]);
    pushLog('cora', 'Proposal', proposals[2]);


    // --- Step 2: SYNTHESIZE (Sequential) ---
    // REMA (Research Manager) merges the 3 proposals into one coherent strategy.
    logger.info('DEBATE', 'Step 2/4: SYNTHESIZE (REMA)');

    const synthesizePrompt =
        `You are REMA (Research Manager). Combine the following three sub-agent proposals into one unified keyword and content strategy for "${topic}" targeting "${targetIcp}".\n` +
        `Identify where they agree, where they conflict, and propose a merged direction.\n\n` +
        `TORA Proposal:\n${proposals[0]}\n\n` +
        `KERA Proposal:\n${proposals[1]}\n\n` +
        `CORA Proposal:\n${proposals[2]}`;

    const synthesis = await invokeAgent(deps, 'rema', synthesizePrompt);
    pushLog('rema', 'Synthesis', synthesis);


    // --- Step 3: CRITIQUE (Parallel) ---
    // TORA, KERA, and CORA review REMA's synthesis and hunt for flaws.
    logger.info('DEBATE', 'Step 3/4: CRITIQUE (Running TORA, KERA, CORA in parallel)');

    const critiquePrompt = (agentRole: string) =>
        `You are participating in a structured debate for the topic: "${topic}". Target ICP: "${targetIcp}".\n` +
        `Your Role: ${agentRole}\n\n` +
        `The Manager (REMA) has proposed the following synthesis. Your job is to find flaws in it based on your domain expertise.\n` +
        `Provide 1-2 concrete risks or missed opportunities. If it is perfect, say "Approved."\n\n` +
        `Synthesis (summary):\n${synthesis.slice(0, 600)}`;

    const critiques = await Promise.all([
        invokeAgent(deps, 'tora', critiquePrompt(getAgent('tora').role)),
        invokeAgent(deps, 'kera', critiquePrompt(getAgent('kera').role)),
        invokeAgent(deps, 'cora', critiquePrompt(getAgent('cora').role)),
    ]);

    pushLog('tora', 'Critique', critiques[0]);
    pushLog('kera', 'Critique', critiques[1]);
    pushLog('cora', 'Critique', critiques[2]);


    // --- Step 4: RESOLVE (Sequential) ---
    // SIMON looks at the synthesis AND the critiques, and locks the final strategy.
    logger.info('DEBATE', 'Step 4/4: RESOLVE (SIMON)');

    const resolvePrompt =
        `You are SIMON (Strategic Orchestrator). This is the final step of the Phase 2 debate for "${topic}".\n` +
        `Review REMA's synthesis and the sub-agents' critiques. Resolve any conflicts.\n` +
        `You must output a [DECISION LOCKED] section that clearly defines the exact Keyword Cluster and Angle that the writers must use. Do not hallucinate.\n\n` +
        `Synthesis:\n${synthesis}\n\n` +
        `Critiques:\n` +
        `TORA: ${critiques[0]}\n` +
        `KERA: ${critiques[1]}\n` +
        `CORA: ${critiques[2]}`;

    const resolution = await invokeAgent(deps, 'simon', resolvePrompt);
    pushLog('simon', 'Locked Resolution', resolution);

    logger.success('DEBATE', 'Phase 2 Structured Debate Complete');

    return {
        lockedResolution: resolution,
        logs
    };
}
