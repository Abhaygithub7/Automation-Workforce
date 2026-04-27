// tests/mcp-pipeline/debate.test.ts
import { describe, it, expect } from 'vitest';
import { runDebateRound } from '../../src/mcp-pipeline/debate.js';
import type { PipelineDeps } from '../../src/mcp-pipeline/simon.js';
import type { CompletionResult } from '../../src/mcp-pipeline/openrouter.js';

// Helper to track invocation order and parallelism
function createTrackingProvider() {
    const invocations: Array<{ agent: string; time: number }> = [];
    const calls: Record<string, number> = {};
    let simulatedTime = 0;

    return {
        complete: async (req: { systemPrompt: string; userPrompt: string }) => {
            // Match agent identity precisely
            const identityPatterns: [string, RegExp][] = [
                ['simon', /You are \*?\*?SIMON\*?\*?/i],
                ['rema', /You are \*?\*?REMA\*?\*?/i],
                ['tora', /You are \*?\*?TORA\*?\*?/i],
                ['kera', /You are \*?\*?KERA\*?\*?/i],
                ['cora', /You are \*?\*?CORA\*?\*?/i],
            ];

            let agentId = 'unknown';
            for (const [name, pattern] of identityPatterns) {
                if (pattern.test(req.systemPrompt) || pattern.test(req.userPrompt)) {
                    agentId = name;
                    break;
                }
            }

            calls[agentId] = (calls[agentId] || 0) + 1;
            const startTime = simulatedTime;

            // Simulate network delay to test parallelism
            await new Promise(r => setTimeout(r, 10));
            simulatedTime += 10;

            invocations.push({ agent: agentId, time: startTime });

            return { content: `Response from ${agentId}` } as CompletionResult;
        },
        invocations,
        calls,
    };
}

describe('Structured Debate Engine', () => {
    it('executes the 4-step debate loop correctly', async () => {
        const provider = createTrackingProvider();
        const logs: string[] = [];
        const deps: PipelineDeps = {
            provider,
            firecrawl: {} as any,
            logger: {
                info: () => { },
                warn: () => { },
                success: () => { },
                error: () => { },
            },
        };

        const result = await runDebateRound(
            'AI Content SaaS',     // topic
            'Marketing Leaders',   // targetIcp
            'Search data...',      // searchContext
            deps
        );

        // 1. Result should contain the final locked resolution from SIMON
        expect(result.lockedResolution).toBe('Response from simon');

        // 2. TORA, KERA, CORA should each be called TWICE (Propose phase + Critique phase)
        // Note: KERA might only be called in Propose depending on our design, let's say all 3 critique
        expect(provider.calls['tora']).toBe(2);
        expect(provider.calls['cora']).toBe(2);
        expect(provider.calls['kera']).toBe(2);

        // 3. REMA (Synthesizer) and SIMON (Resolver) should each be called ONCE
        expect(provider.calls['rema']).toBe(1);
        expect(provider.calls['simon']).toBe(1);

        // 4. Check temporal ordering (Parallel execution testing)
        // Group 1: Propose (tora, kera, cora running at same time T0)
        // Group 2: Synthesize (rema running at T1)
        // Group 3: Critique (tora, kera, cora running at same time T2)
        // Group 4: Resolve (simon running at T3)
        const sortedInvocations = [...provider.invocations].sort((a, b) => a.time - b.time);

        // The first 3 should be propose
        const proposePhase = sortedInvocations.slice(0, 3).map(i => i.agent);
        expect(proposePhase).toContain('tora');
        expect(proposePhase).toContain('kera');
        expect(proposePhase).toContain('cora');

        // Next is rema
        expect(sortedInvocations[3].agent).toBe('rema');

        // Next 3 are critiques
        const critiquePhase = sortedInvocations.slice(4, 7).map(i => i.agent);
        expect(critiquePhase).toContain('tora');
        expect(critiquePhase).toContain('kera');
        expect(critiquePhase).toContain('cora');

        // Final is simon
        expect(sortedInvocations[7].agent).toBe('simon');
    });
});
