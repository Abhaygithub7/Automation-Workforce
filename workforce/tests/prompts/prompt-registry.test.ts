import { describe, it, expect } from 'vitest';
import {
  getPromptTemplate,
  getAllPromptTemplates,
  type PromptTemplate,
} from '../../src/prompts/prompt-registry.js';
import { AGENT_REGISTRY } from '../../src/agents/agent-registry.js';

describe('PromptTemplate type', () => {
  it('has required fields: agentId, systemPrompt, outputFormat', () => {
    const template = getPromptTemplate('simon');
    expect(template.agentId).toBe('simon');
    expect(typeof template.systemPrompt).toBe('string');
    expect(template.systemPrompt.length).toBeGreaterThan(50);
    expect(typeof template.outputFormat).toBe('string');
    expect(template.outputFormat.length).toBeGreaterThan(0);
  });

  it('has stepPrompts object', () => {
    const template = getPromptTemplate('simon');
    expect(template.stepPrompts).toBeDefined();
    expect(typeof template.stepPrompts).toBe('object');
  });
});

describe('getPromptTemplate', () => {
  it('returns template for a valid agent id', () => {
    const template = getPromptTemplate('seo-manager');
    expect(template.agentId).toBe('seo-manager');
  });

  it('throws for unknown agent id', () => {
    expect(() => getPromptTemplate('nonexistent')).toThrow('No prompt template for agent: nonexistent');
  });
});

describe('getAllPromptTemplates', () => {
  it('returns templates for all 26 agents', () => {
    const templates = getAllPromptTemplates();
    expect(templates).toHaveLength(AGENT_REGISTRY.length);
  });

  it('every agent in registry has a corresponding template', () => {
    for (const agent of AGENT_REGISTRY) {
      const template = getPromptTemplate(agent.id);
      expect(template.agentId).toBe(agent.id);
    }
  });
});

describe('system prompts contain agent identity', () => {
  it('includes agent name in system prompt', () => {
    const template = getPromptTemplate('keyword-strategist');
    expect(template.systemPrompt).toContain('Keyword Strategist');
  });

  it('includes domain expertise in system prompt', () => {
    const template = getPromptTemplate('keyword-strategist');
    expect(template.systemPrompt).toContain('keyword');
  });

  it('includes responsibilities in system prompt', () => {
    const template = getPromptTemplate('simon');
    expect(template.systemPrompt).toContain('resolve');
  });
});

describe('output formats match agent roles', () => {
  it('orchestrator has resolution format', () => {
    const template = getPromptTemplate('simon');
    expect(template.outputFormat).toContain('Approved Decisions');
    expect(template.outputFormat).toContain('Locked Constraints');
  });

  it('managers have synthesis format', () => {
    const template = getPromptTemplate('seo-manager');
    expect(template.outputFormat).toContain('Agreed Positions');
    expect(template.outputFormat).toContain('Escalation Items');
  });

  it('specialists have proposal format', () => {
    const template = getPromptTemplate('keyword-strategist');
    expect(template.outputFormat).toContain('Observations');
    expect(template.outputFormat).toContain('Confidence Level');
  });

  it('executors have proposal format', () => {
    const template = getPromptTemplate('technical-seo-engineer');
    expect(template.outputFormat).toContain('Observations');
    expect(template.outputFormat).toContain('Confidence Level');
  });
});

describe('stepPrompts by role', () => {
  it('simon has resolve step prompt', () => {
    const template = getPromptTemplate('simon');
    expect(template.stepPrompts.resolve).toBeDefined();
    expect(typeof template.stepPrompts.resolve).toBe('function');
  });

  it('managers have synthesize and critique step prompts', () => {
    const template = getPromptTemplate('seo-manager');
    expect(template.stepPrompts.synthesize).toBeDefined();
    expect(template.stepPrompts.critique).toBeDefined();
  });

  it('specialists have propose step prompt', () => {
    const template = getPromptTemplate('keyword-strategist');
    expect(template.stepPrompts.propose).toBeDefined();
  });

  it('executors have propose step prompt', () => {
    const template = getPromptTemplate('clarity-engineer');
    expect(template.stepPrompts.propose).toBeDefined();
  });
});

describe('step prompt functions produce valid output', () => {
  it('propose builds prompt with task and context summary', () => {
    const template = getPromptTemplate('keyword-strategist');
    const result = template.stepPrompts.propose!(
      { keywordCluster: { primary: 'test', secondary: ['a'], intent: 'informational' } },
      'Select keywords for this blog',
    );
    expect(result).toContain('Select keywords for this blog');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('synthesize builds prompt with proposals', () => {
    const template = getPromptTemplate('seo-manager');
    const result = template.stepPrompts.synthesize!(
      ['Proposal A content', 'Proposal B content'],
      'Approve keyword strategy',
    );
    expect(result).toContain('Proposal A content');
    expect(result).toContain('Proposal B content');
    expect(result).toContain('Approve keyword strategy');
  });

  it('critique builds prompt with syntheses', () => {
    const template = getPromptTemplate('editorial-manager');
    const result = template.stepPrompts.critique!(
      ['SEO team synthesis', 'Marketing team synthesis'],
    );
    expect(result).toContain('SEO team synthesis');
    expect(result).toContain('Marketing team synthesis');
  });

  it('resolve builds prompt with syntheses and critiques', () => {
    const template = getPromptTemplate('simon');
    const result = template.stepPrompts.resolve!(
      ['Team A synthesis', 'Team B synthesis'],
      ['Critique from A', 'Critique from B'],
    );
    expect(result).toContain('Team A synthesis');
    expect(result).toContain('Critique from A');
  });
});
