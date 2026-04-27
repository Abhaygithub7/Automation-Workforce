import type { SessionContext } from '../session/session-context.js';

export interface PromptTemplate {
  agentId: string;
  systemPrompt: string;
  outputFormat: string;
  stepPrompts: {
    propose?: (ctx: Partial<SessionContext>, task: string) => string;
    synthesize?: (proposals: string[], task: string) => string;
    critique?: (syntheses: string[]) => string;
    resolve?: (syntheses: string[], critiques: string[], task?: string) => string;
  };
}

export const PROPOSAL_FORMAT = `## [Agent Name]

Observations:
[What you observed about the task/inputs]

Requirements:
[What must be done]

Risks:
1. [Concrete risk with impact]
2. [Concrete risk with impact]
3. [Concrete risk with impact]

Recommendations:
[Your recommendation]

Confidence Level: Low | Medium | High`;

export const SYNTHESIS_FORMAT = `## Team Synthesis — [Team Name]

Agreed Positions:
[Positions all sub-agents agree on]

Internal Conflicts:
[Where sub-agents disagreed and why]

Open Risks:
[Unresolved risks to escalate]

Escalation Items:
[Issues requiring Simon decision]`;

export const RESOLUTION_FORMAT = `## Simon Resolution

Approved Decisions:
[What is approved to advance]

Rejected Proposals:
[What is rejected and why]

Locked Constraints:
[Non-negotiables for next phase]

Next Phase Authorization: Approved | Revision Required`;

export function buildProposePrompt(task: string, ctx: Partial<SessionContext>): string {
  const parts = [`## Task`, task];
  const ctxKeys = Object.keys(ctx).filter((k) => ctx[k as keyof SessionContext] !== undefined);
  if (ctxKeys.length > 0) {
    parts.push('', '## Session Context', JSON.stringify(ctx, null, 2));
  }
  return parts.join('\n');
}

export function buildSynthesizePrompt(proposals: string[], task: string): string {
  const parts = [
    `Synthesize the following proposals into a unified team position.`,
    '',
    '## Proposals',
    ...proposals.map((p, i) => `### Proposal ${i + 1}\n${p}`),
    '',
    '## Original Task',
    task,
  ];
  return parts.join('\n');
}

export function buildCritiquePrompt(syntheses: string[]): string {
  const parts = [
    `Review the team syntheses below and provide cross-team critique.`,
    `Identify 1-3 risks and 1-3 alignment opportunities.`,
    '',
    '## Team Syntheses',
    ...syntheses.map((s, i) => `### Synthesis ${i + 1}\n${s}`),
  ];
  return parts.join('\n');
}

export function buildResolvePrompt(syntheses: string[], critiques: string[], task?: string): string {
  const parts = [
    `Resolve the following debate and make final decisions.`,
    '',
    '## Team Syntheses',
    ...syntheses.map((s, i) => `### Synthesis ${i + 1}\n${s}`),
    '',
    '## Cross-Team Critiques',
    ...critiques.map((c, i) => `### Critique ${i + 1}\n${c}`),
  ];
  if (task) {
    parts.push('', '## Original Task', task);
  }
  return parts.join('\n');
}
