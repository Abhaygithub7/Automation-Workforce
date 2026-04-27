import { describe, it, expect } from 'vitest';
import {
  runDebateRound,
  type DebateRoundConfig,
  type DebateResult,
} from '../../src/orchestration/debate-round.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import { createBlogSession } from '../../src/session/blog-session.js';

describe('runDebateRound', () => {
  function makeConfig(overrides?: Partial<DebateRoundConfig>): DebateRoundConfig {
    return {
      task: 'Define keyword strategy for this blog.',
      proposers: ['keyword-strategist', 'serp-optimization-analyst'],
      managers: ['seo-manager', 'editorial-manager'],
      sessionContext: { brand: 'Acme Corp' },
      ...overrides,
    };
  }

  it('collects proposals from all proposer agents', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'My proposal.',
      agentResponses: {
        'keyword-strategist': 'Proposal: target "ai blog generation"',
        'serp-optimization-analyst': 'Proposal: optimize for featured snippet',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runDebateRound(makeConfig(), session, provider);

    expect(result.proposals).toHaveLength(2);
    expect(result.proposals[0].agentId).toBe('keyword-strategist');
    expect(result.proposals[0].content).toBe('Proposal: target "ai blog generation"');
    expect(result.proposals[1].agentId).toBe('serp-optimization-analyst');
    expect(result.proposals[1].content).toBe('Proposal: optimize for featured snippet');
  });

  it('collects syntheses from team managers', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'Synthesized position.',
      agentResponses: {
        'seo-manager': 'SEO synthesis: align on "ai blog generation"',
        'editorial-manager': 'Editorial synthesis: ensure readability',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runDebateRound(makeConfig(), session, provider);

    expect(result.syntheses).toHaveLength(2);
    expect(result.syntheses[0].agentId).toBe('seo-manager');
    expect(result.syntheses[0].content).toContain('SEO synthesis');
    expect(result.syntheses[1].agentId).toBe('editorial-manager');
  });

  it('collects cross-team critiques from managers', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'Critique: 1 risk, 1 opportunity.',
    });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runDebateRound(makeConfig(), session, provider);

    expect(result.critiques).toHaveLength(2);
    result.critiques.forEach((c) => {
      expect(c.content).toContain('Critique');
    });
  });

  it('ends with Simon resolution', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        simon: 'Resolution: approved. Keyword locked: "ai blog generation".',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runDebateRound(makeConfig(), session, provider);

    expect(result.resolution.agentId).toBe('simon');
    expect(result.resolution.content).toContain('Resolution: approved');
  });

  it('feeds proposals into synthesis prompts', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        'keyword-strategist': 'UNIQUE_PROPOSAL_MARKER_KW',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    await runDebateRound(makeConfig(), session, provider);

    // The manager synthesis request should contain the proposals
    const managerRequests = provider.requests.filter(
      (r) => r.agentId === 'seo-manager' || r.agentId === 'editorial-manager'
    );
    // First manager request is the synthesis step (index depends on order)
    const synthesisRequest = managerRequests[0];
    expect(synthesisRequest.userPrompt).toContain('UNIQUE_PROPOSAL_MARKER_KW');
  });

  it('feeds syntheses into critique prompts', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        'seo-manager': 'UNIQUE_SYNTHESIS_MARKER_SEO',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    await runDebateRound(makeConfig(), session, provider);

    // Critique requests should contain the syntheses
    // Managers are called 3 times: synthesis, critique, and Simon gets resolution
    // Critiques happen after syntheses
    const allRequests = provider.requests;
    const critiqueRequests = allRequests.filter(
      (r) => r.userPrompt.includes('## Team Syntheses')
    );
    expect(critiqueRequests.length).toBeGreaterThanOrEqual(1);
    const hasSynthesisMarker = critiqueRequests.some((r) =>
      r.userPrompt.includes('UNIQUE_SYNTHESIS_MARKER_SEO')
    );
    expect(hasSynthesisMarker).toBe(true);
  });

  it('feeds critiques into Simon resolution prompt', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'UNIQUE_CRITIQUE_MARKER',
      agentResponses: {
        simon: 'Resolution: proceed.',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    await runDebateRound(makeConfig(), session, provider);

    const simonRequest = provider.requests.find((r) => r.agentId === 'simon');
    expect(simonRequest).toBeDefined();
    expect(simonRequest!.userPrompt).toContain('UNIQUE_CRITIQUE_MARKER');
  });

  it('logs all agent invocations', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runDebateRound(makeConfig(), session, provider);

    // 2 proposers + 2 manager syntheses + 2 manager critiques + 1 simon = 7
    expect(result.logs).toHaveLength(7);
    expect(result.logs.every((l) => l.sessionId === session.id)).toBe(true);
  });
});
