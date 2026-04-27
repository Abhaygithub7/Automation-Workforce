export type Team =
  | 'orchestration'
  | 'seo'
  | 'editorial'
  | 'marketing'
  | 'image'
  | 'validation'
  | 'data_intelligence';

export type AgentRole = 'orchestrator' | 'manager' | 'specialist' | 'executor';

export interface AgentDefinition {
  id: string;
  name: string;
  team: Team;
  tier: 1 | 2 | 3;
  role: AgentRole;
}

export const AGENT_REGISTRY: readonly AgentDefinition[] = [
  // Orchestration
  { id: 'simon', name: 'Simon', team: 'orchestration', tier: 1, role: 'orchestrator' },

  // SEO Team
  { id: 'seo-manager', name: 'SEO Team Manager', team: 'seo', tier: 1, role: 'manager' },
  { id: 'keyword-strategist', name: 'Keyword Strategist', team: 'seo', tier: 2, role: 'specialist' },
  { id: 'technical-seo-engineer', name: 'Technical SEO Engineer', team: 'seo', tier: 3, role: 'executor' },
  { id: 'serp-optimization-analyst', name: 'SERP Optimization Analyst', team: 'seo', tier: 2, role: 'specialist' },

  // Editorial Team
  { id: 'editorial-manager', name: 'Editorial Team Manager', team: 'editorial', tier: 1, role: 'manager' },
  { id: 'structure-architect', name: 'Structure Architect', team: 'editorial', tier: 2, role: 'specialist' },
  { id: 'clarity-engineer', name: 'Clarity Engineer', team: 'editorial', tier: 3, role: 'executor' },
  { id: 'flow-editor', name: 'Flow Editor', team: 'editorial', tier: 3, role: 'executor' },

  // Marketing Team
  { id: 'marketing-manager', name: 'Marketing Team Manager', team: 'marketing', tier: 1, role: 'manager' },
  { id: 'icp-specialist', name: 'ICP Specialist', team: 'marketing', tier: 2, role: 'specialist' },
  { id: 'conversion-strategist', name: 'Conversion Strategist', team: 'marketing', tier: 2, role: 'specialist' },
  { id: 'persuasion-psychologist', name: 'Persuasion Psychologist', team: 'marketing', tier: 2, role: 'specialist' },
  { id: 'bias-architect', name: 'Bias Architect', team: 'marketing', tier: 2, role: 'specialist' },
  { id: 'differentiation-strategist', name: 'Differentiation Strategist', team: 'marketing', tier: 2, role: 'specialist' },

  // Image Team
  { id: 'image-manager', name: 'Image Team Manager', team: 'image', tier: 1, role: 'manager' },
  { id: 'visual-opportunity-analyzer', name: 'Visual Opportunity Analyzer', team: 'image', tier: 2, role: 'specialist' },
  { id: 'visual-concept-designer', name: 'Visual Concept Designer', team: 'image', tier: 2, role: 'specialist' },
  { id: 'gemini-prompt-engineer', name: 'Gemini Prompt Engineer', team: 'image', tier: 3, role: 'executor' },
  { id: 'accessibility-metadata-engineer', name: 'Accessibility & Metadata Engineer', team: 'image', tier: 3, role: 'executor' },

  // Validation Team
  { id: 'validation-manager', name: 'Validation Team Manager', team: 'validation', tier: 1, role: 'manager' },
  { id: 'structural-auditor', name: 'Structural Auditor', team: 'validation', tier: 3, role: 'executor' },
  { id: 'seo-geo-compliance-auditor', name: 'SEO & GEO Compliance Auditor', team: 'validation', tier: 3, role: 'executor' },
  { id: 'instruction-compliance-auditor', name: 'Instruction Compliance Auditor', team: 'validation', tier: 3, role: 'executor' },
  { id: 'visual-compliance-auditor', name: 'Visual Compliance Auditor', team: 'validation', tier: 3, role: 'executor' },

  // Data Intelligence
  { id: 'data-intelligence-agent', name: 'Data Intelligence Agent', team: 'data_intelligence', tier: 2, role: 'specialist' },
];

export function getAgent(id: string): AgentDefinition {
  const agent = AGENT_REGISTRY.find((a) => a.id === id);
  if (!agent) {
    throw new Error(`Unknown agent: ${id}`);
  }
  return agent;
}

export function getAgentsByTeam(team: Team): AgentDefinition[] {
  return AGENT_REGISTRY.filter((a) => a.team === team);
}

export function getAgentsByTier(tier: 1 | 2 | 3): AgentDefinition[] {
  return AGENT_REGISTRY.filter((a) => a.tier === tier);
}
