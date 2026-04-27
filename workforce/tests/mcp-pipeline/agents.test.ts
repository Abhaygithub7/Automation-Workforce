// tests/mcp-pipeline/agents.test.ts
import { describe, it, expect } from 'vitest';
import {
    getAgent,
    getAllAgents,
    getAgentsByManager,
    type AgentDefinition,
} from '../../src/mcp-pipeline/agents.js';

describe('Agent Registry', () => {
    it('has exactly 10 agents defined', () => {
        expect(getAllAgents()).toHaveLength(10);
    });

    it('retrieves SIMON by id', () => {
        const simon = getAgent('simon');
        expect(simon.id).toBe('simon');
        expect(simon.role).toBe('Orchestrator & QA Gate');
        expect(simon.tier).toBe(1);
        expect(simon.reportsTo).toBeUndefined();
    });

    it('retrieves REMA by id', () => {
        const rema = getAgent('rema');
        expect(rema.id).toBe('rema');
        expect(rema.role).toBe('Research Manager');
        expect(rema.tier).toBe(1);
        expect(rema.reportsTo).toBe('simon');
    });

    it('retrieves all REMA sub-agents', () => {
        const subs = getAgentsByManager('rema');
        const ids = subs.map(a => a.id);
        expect(ids).toContain('tora');
        expect(ids).toContain('publo');
        expect(ids).toContain('kera');
        expect(ids).toContain('cora');
        expect(subs).toHaveLength(4);
    });

    it('retrieves all COCR sub-agents', () => {
        const subs = getAgentsByManager('cocr');
        const ids = subs.map(a => a.id);
        expect(ids).toContain('draftr');
        expect(ids).toContain('bloco');
        expect(ids).toContain('hugo');
        expect(subs).toHaveLength(3);
    });

    it('assigns correct tiers to all agents', () => {
        // Tier 1: strategics (SIMON, REMA, COCR)
        expect(getAgent('simon').tier).toBe(1);
        expect(getAgent('rema').tier).toBe(1);
        expect(getAgent('cocr').tier).toBe(1);

        // Tier 2: specialists (TORA, KERA, CORA, DRAFTR, BLOCO)
        expect(getAgent('tora').tier).toBe(2);
        expect(getAgent('kera').tier).toBe(2);
        expect(getAgent('cora').tier).toBe(2);
        expect(getAgent('draftr').tier).toBe(2);
        expect(getAgent('bloco').tier).toBe(2);

        // Tier 3: execution (PUBLO, HUGO)
        expect(getAgent('publo').tier).toBe(3);
        expect(getAgent('hugo').tier).toBe(3);
    });

    it('marks MCP-enabled agents correctly', () => {
        expect(getAgent('tora').mcpTools).toContain('firecrawl');
        expect(getAgent('kera').mcpTools).toContain('firecrawl');
        expect(getAgent('cora').mcpTools).toContain('firecrawl');
        expect(getAgent('simon').mcpTools).toBeUndefined();
        expect(getAgent('draftr').mcpTools).toBeUndefined();
        expect(getAgent('bloco').mcpTools).toBeUndefined();
    });

    it('throws for unknown agent id', () => {
        expect(() => getAgent('nonexistent')).toThrow('Unknown agent: nonexistent');
    });
});
