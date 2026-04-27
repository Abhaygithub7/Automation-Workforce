import type { ExecutionMode } from './blog-session.js';

export interface PhaseDefinition {
  phase: number;
  name: string;
}

export const NEW_BLOG_PHASES: readonly PhaseDefinition[] = [
  { phase: 0, name: 'Session Initialization' },
  { phase: 1, name: 'Knowledge Retrieval' },
  { phase: 2, name: 'Keyword Selection & Intent Definition' },
  { phase: 3, name: 'SERP & GEO Intelligence Collection' },
  { phase: 4, name: 'Strategic Roundtable' },
  { phase: 5, name: 'Outline Construction' },
  { phase: 6, name: 'SEO & GEO Blueprint Finalization' },
  { phase: 7, name: 'Image Opportunity & Concept Approval' },
  { phase: 8, name: 'Draft Creation' },
  { phase: 9, name: 'Image Prompt Finalization & Generation' },
  { phase: 10, name: 'Optimization Round' },
  { phase: 11, name: 'Validation Phase' },
  { phase: 12, name: 'JSON Export & Session Closure' },
  { phase: 13, name: 'Webflow Publish' },
];

export const CONTENT_REFRESH_PHASES: readonly PhaseDefinition[] = [
  { phase: 0, name: 'Refresh Session Initialization' },
  { phase: 1, name: 'Knowledge Retrieval' },
  { phase: 2, name: 'SERP & GEO Intelligence Collection' },
  { phase: 3, name: 'Refresh Strategic Roundtable' },
  { phase: 4, name: 'Targeted Draft Revision' },
  { phase: 5, name: 'Optimization Round' },
  { phase: 6, name: 'Validation Phase' },
  { phase: 7, name: 'JSON Export & Session Closure' },
];

export function getPhasesForMode(mode: ExecutionMode): readonly PhaseDefinition[] {
  return mode === 'content_refresh' ? CONTENT_REFRESH_PHASES : NEW_BLOG_PHASES;
}
