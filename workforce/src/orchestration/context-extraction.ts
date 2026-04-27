import type { ExecutionMode } from '../session/blog-session.js';
import type { SessionContext } from '../session/session-context.js';

export interface PhaseContextInput {
  phase: number;
  executionMode: ExecutionMode;
  resolutionContent: string;
}

// Phases that produce context updates and which keys they write
const CONTEXT_PHASES_NEW_BLOG: Record<number, string[]> = {
  2: ['keywordCluster'],
  4: ['differentiationAngle', 'readabilityTarget', 'icpStyleBrief'],
  5: ['outline'],
  6: ['seoBlueprint'],
  8: ['draft'],
  10: ['draft'],
};

const CONTEXT_PHASES_REFRESH: Record<number, string[]> = {
  3: ['differentiationAngle', 'readabilityTarget', 'icpStyleBrief'],
  4: ['draft'],
  5: ['draft'],
};

export function extractPhaseContext(input: PhaseContextInput): Partial<SessionContext> {
  const phaseMap =
    input.executionMode === 'content_refresh'
      ? CONTEXT_PHASES_REFRESH
      : CONTEXT_PHASES_NEW_BLOG;

  const keys = phaseMap[input.phase];
  if (!keys) {
    return {};
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(input.resolutionContent);
  } catch {
    return {};
  }

  const updates: Partial<SessionContext> = {};
  for (const key of keys) {
    if (key in parsed) {
      (updates as Record<string, unknown>)[key] = parsed[key];
    }
  }

  return updates;
}
