import { describe, it, expect } from 'vitest';
import {
  AGENT_REGISTRY,
  getAgent,
  getAgentsByTeam,
  getAgentsByTier,
  type AgentDefinition,
} from '../../src/agents/agent-registry.js';

describe('Agent Registry', () => {
  describe('AGENT_REGISTRY', () => {
    it('contains simon as the strategic orchestrator', () => {
      const simon = AGENT_REGISTRY.find((a) => a.id === 'simon');
      expect(simon).toBeDefined();
      expect(simon!.name).toBe('Simon');
      expect(simon!.team).toBe('orchestration');
      expect(simon!.tier).toBe(1);
    });

    it('contains all 5 team managers at tier 1', () => {
      const managers = AGENT_REGISTRY.filter(
        (a) => a.role === 'manager' && a.id !== 'simon'
      );
      // SEO, Editorial, Marketing, Image, Validation
      // Data Intelligence is a direct report to Simon but role=specialist, not manager
      expect(managers).toHaveLength(5);
      managers.forEach((m) => {
        expect(m.tier).toBe(1);
      });
    });

    it('contains agents across all 6 teams plus orchestration', () => {
      const teams = new Set(AGENT_REGISTRY.map((a) => a.team));
      expect(teams).toContain('orchestration');
      expect(teams).toContain('seo');
      expect(teams).toContain('editorial');
      expect(teams).toContain('marketing');
      expect(teams).toContain('image');
      expect(teams).toContain('validation');
      expect(teams).toContain('data_intelligence');
    });

    it('has unique ids for every agent', () => {
      const ids = AGENT_REGISTRY.map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('assigns tiers 1, 2, or 3 only', () => {
      AGENT_REGISTRY.forEach((a) => {
        expect([1, 2, 3]).toContain(a.tier);
      });
    });
  });

  describe('getAgent', () => {
    it('returns an agent by id', () => {
      const agent = getAgent('simon');
      expect(agent.name).toBe('Simon');
    });

    it('throws for unknown agent id', () => {
      expect(() => getAgent('nonexistent')).toThrow('Unknown agent: nonexistent');
    });
  });

  describe('getAgentsByTeam', () => {
    it('returns all SEO team agents', () => {
      const seoAgents = getAgentsByTeam('seo');
      expect(seoAgents.length).toBeGreaterThanOrEqual(4);
      seoAgents.forEach((a) => {
        expect(a.team).toBe('seo');
      });
    });

    it('returns empty array for unknown team', () => {
      const agents = getAgentsByTeam('nonexistent' as any);
      expect(agents).toEqual([]);
    });
  });

  describe('getAgentsByTier', () => {
    it('returns all tier 1 strategic agents', () => {
      const tier1 = getAgentsByTier(1);
      expect(tier1.length).toBeGreaterThanOrEqual(6); // simon + 5 team managers
      tier1.forEach((a) => {
        expect(a.tier).toBe(1);
      });
    });

    it('returns tier 3 execution agents', () => {
      const tier3 = getAgentsByTier(3);
      expect(tier3.length).toBeGreaterThanOrEqual(1);
      tier3.forEach((a) => {
        expect(a.tier).toBe(3);
      });
    });
  });
});
