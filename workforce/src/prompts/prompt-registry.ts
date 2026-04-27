import type { PromptTemplate } from './types.js';
import { orchestrationPrompts } from './orchestration-prompts.js';
import { seoPrompts } from './seo-prompts.js';
import { editorialPrompts } from './editorial-prompts.js';
import { marketingPrompts } from './marketing-prompts.js';
import { imagePrompts } from './image-prompts.js';
import { validationPrompts } from './validation-prompts.js';
import { dataIntelligencePrompts } from './data-intelligence-prompts.js';

export type { PromptTemplate } from './types.js';

const ALL_TEMPLATES: readonly PromptTemplate[] = [
  ...orchestrationPrompts,
  ...seoPrompts,
  ...editorialPrompts,
  ...marketingPrompts,
  ...imagePrompts,
  ...validationPrompts,
  ...dataIntelligencePrompts,
];

const templateMap = new Map<string, PromptTemplate>(
  ALL_TEMPLATES.map((t) => [t.agentId, t]),
);

export function getPromptTemplate(agentId: string): PromptTemplate {
  const template = templateMap.get(agentId);
  if (!template) {
    throw new Error(`No prompt template for agent: ${agentId}`);
  }
  return template;
}

export function getAllPromptTemplates(): readonly PromptTemplate[] {
  return ALL_TEMPLATES;
}
