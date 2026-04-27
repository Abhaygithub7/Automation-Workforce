// src/mcp-pipeline/agents.ts

export interface AgentDefinition {
    id: string;
    role: string;
    tier: 1 | 2 | 3;
    reportsTo?: string;
    mcpTools?: string[];
}

const AGENTS: AgentDefinition[] = [
    // Tier 1 — Strategic
    { id: 'simon', role: 'Orchestrator & QA Gate', tier: 1 },
    { id: 'rema', role: 'Research Manager', tier: 1, reportsTo: 'simon' },
    { id: 'cocr', role: 'Content Creation Manager', tier: 1, reportsTo: 'simon' },

    // Tier 2 — Specialists (REMA subs)
    { id: 'tora', role: 'Topic Researcher', tier: 2, reportsTo: 'rema', mcpTools: ['firecrawl'] },
    { id: 'kera', role: 'Keyword Researcher', tier: 2, reportsTo: 'rema', mcpTools: ['firecrawl'] },
    { id: 'cora', role: 'Competitor Research Analyst', tier: 2, reportsTo: 'rema', mcpTools: ['firecrawl'] },

    // Tier 3 — Execution (REMA sub)
    { id: 'publo', role: 'Published Blogs Keeper', tier: 3, reportsTo: 'rema' },

    // Tier 2 — Specialist (COCR subs)
    { id: 'draftr', role: 'Initial Content Drafter', tier: 2, reportsTo: 'cocr' },
    { id: 'bloco', role: 'Lead Content Expander', tier: 2, reportsTo: 'cocr' },

    // Tier 3 — Execution (COCR sub)
    { id: 'hugo', role: 'SEO & HTML Structuring Agent', tier: 3, reportsTo: 'cocr' },
];

const agentMap = new Map(AGENTS.map(a => [a.id, a]));

export function getAgent(id: string): AgentDefinition {
    const agent = agentMap.get(id);
    if (!agent) {
        throw new Error(`Unknown agent: ${id}`);
    }
    return agent;
}

export function getAllAgents(): AgentDefinition[] {
    return [...AGENTS];
}

export function getAgentsByManager(managerId: string): AgentDefinition[] {
    return AGENTS.filter(a => a.reportsTo === managerId);
}
