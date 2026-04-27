import type { ExecutionMode } from '../session/blog-session.js';

interface ProceduralHandler {
  phase: number;
  name: string;
  type: 'procedural';
}

interface DebateHandler {
  phase: number;
  name: string;
  type: 'debate';
  proposers: string[];
  managers: string[];
}

export type PhaseHandler = ProceduralHandler | DebateHandler;

const NEW_BLOG_HANDLERS: PhaseHandler[] = [
  // Phase 0 — Session Initialization
  { phase: 0, name: 'Session Initialization', type: 'procedural' },

  // Phase 1 — Knowledge Retrieval
  { phase: 1, name: 'Knowledge Retrieval', type: 'procedural' },

  // Phase 2 — Keyword Selection & Intent Definition
  {
    phase: 2,
    name: 'Keyword Selection & Intent Definition',
    type: 'debate',
    proposers: ['keyword-strategist', 'data-intelligence-agent'],
    managers: ['seo-manager'],
  },

  // Phase 3 — SERP & GEO Intelligence Collection
  { phase: 3, name: 'SERP & GEO Intelligence Collection', type: 'procedural' },

  // Phase 4 — Strategic Roundtable
  {
    phase: 4,
    name: 'Strategic Roundtable',
    type: 'debate',
    proposers: [
      'keyword-strategist',
      'serp-optimization-analyst',
      'structure-architect',
      'icp-specialist',
      'differentiation-strategist',
      'visual-opportunity-analyzer',
    ],
    managers: ['seo-manager', 'editorial-manager', 'marketing-manager', 'image-manager'],
  },

  // Phase 5 — Outline Construction
  {
    phase: 5,
    name: 'Outline Construction',
    type: 'debate',
    proposers: ['structure-architect'],
    managers: ['editorial-manager', 'seo-manager', 'marketing-manager'],
  },

  // Phase 6 — SEO & GEO Blueprint Finalization
  {
    phase: 6,
    name: 'SEO & GEO Blueprint Finalization',
    type: 'debate',
    proposers: ['technical-seo-engineer', 'serp-optimization-analyst'],
    managers: ['seo-manager'],
  },

  // Phase 7 — Image Opportunity & Concept Approval
  {
    phase: 7,
    name: 'Image Opportunity & Concept Approval',
    type: 'debate',
    proposers: ['visual-opportunity-analyzer', 'visual-concept-designer'],
    managers: ['image-manager', 'seo-manager', 'editorial-manager', 'marketing-manager'],
  },

  // Phase 8 — Draft Creation
  {
    phase: 8,
    name: 'Draft Creation',
    type: 'debate',
    proposers: [
      'clarity-engineer',
      'flow-editor',
      'icp-specialist',
      'conversion-strategist',
      'bias-architect',
    ],
    managers: ['editorial-manager', 'marketing-manager', 'seo-manager'],
  },

  // Phase 9 — Image Prompt Finalization & Generation
  {
    phase: 9,
    name: 'Image Prompt Finalization & Generation',
    type: 'procedural',
  },

  // Phase 10 — Optimization Round
  {
    phase: 10,
    name: 'Optimization Round',
    type: 'debate',
    proposers: [
      'serp-optimization-analyst',
      'clarity-engineer',
      'flow-editor',
      'conversion-strategist',
    ],
    managers: ['seo-manager', 'editorial-manager', 'marketing-manager', 'image-manager'],
  },

  // Phase 11 — Validation Phase
  { phase: 11, name: 'Validation Phase', type: 'procedural' },

  // Phase 12 — JSON Export & Session Closure
  { phase: 12, name: 'JSON Export & Session Closure', type: 'procedural' },

  // Phase 13 — Webflow Publish
  { phase: 13, name: 'Webflow Publish', type: 'procedural' },
];

const CONTENT_REFRESH_HANDLERS: PhaseHandler[] = [
  { phase: 0, name: 'Refresh Session Initialization', type: 'procedural' },
  { phase: 1, name: 'Knowledge Retrieval', type: 'procedural' },
  { phase: 2, name: 'SERP & GEO Intelligence Collection', type: 'procedural' },
  {
    phase: 3,
    name: 'Refresh Strategic Roundtable',
    type: 'debate',
    proposers: [
      'keyword-strategist',
      'serp-optimization-analyst',
      'differentiation-strategist',
      'icp-specialist',
    ],
    managers: ['seo-manager', 'editorial-manager', 'marketing-manager'],
  },
  {
    phase: 4,
    name: 'Targeted Draft Revision',
    type: 'debate',
    proposers: ['clarity-engineer', 'flow-editor', 'conversion-strategist'],
    managers: ['editorial-manager', 'marketing-manager', 'seo-manager'],
  },
  {
    phase: 5,
    name: 'Optimization Round',
    type: 'debate',
    proposers: ['serp-optimization-analyst', 'clarity-engineer'],
    managers: ['seo-manager', 'editorial-manager', 'marketing-manager'],
  },
  { phase: 6, name: 'Validation Phase', type: 'procedural' },
  { phase: 7, name: 'JSON Export & Session Closure', type: 'procedural' },
];

export function getPhaseHandler(phase: number, mode: ExecutionMode): PhaseHandler {
  const handlers = mode === 'content_refresh' ? CONTENT_REFRESH_HANDLERS : NEW_BLOG_HANDLERS;
  const handler = handlers.find((h) => h.phase === phase);
  if (!handler) {
    throw new Error(`No handler for phase ${phase} in ${mode} mode`);
  }
  return handler;
}
