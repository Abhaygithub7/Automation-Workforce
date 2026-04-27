import type { BlogSession } from '../session/blog-session.js';
import type { LLMProvider } from '../agents/llm-provider.js';
import { invokeAgent, type AgentLogEntry } from '../agents/invoke-agent.js';
import { getPromptTemplate } from '../prompts/prompt-registry.js';
import { buildProposePrompt, buildSynthesizePrompt, buildCritiquePrompt, buildResolvePrompt } from '../prompts/types.js';

export interface DebateRoundConfig {
  task: string;
  proposers: string[];
  managers: string[];
  sessionContext: Record<string, unknown>;
}

interface DebateEntry {
  agentId: string;
  content: string;
}

export interface DebateResult {
  proposals: DebateEntry[];
  syntheses: DebateEntry[];
  critiques: DebateEntry[];
  resolution: DebateEntry;
  logs: AgentLogEntry[];
}

export async function runDebateRound(
  config: DebateRoundConfig,
  session: BlogSession,
  llmProvider: LLMProvider,
): Promise<DebateResult> {
  const logs: AgentLogEntry[] = [];

  // Step 1 — Proposals from sub-agents
  const proposals: DebateEntry[] = [];
  for (const agentId of config.proposers) {
    const template = getPromptTemplate(agentId);
    const task = template.stepPrompts.propose
      ? template.stepPrompts.propose(config.sessionContext, config.task)
      : buildProposePrompt(config.task, config.sessionContext);

    const result = await invokeAgent(
      { agentId, task, sessionContext: config.sessionContext },
      session,
      llmProvider,
    );
    proposals.push({ agentId, content: result.content });
    logs.push(result.log);
  }

  // Step 2 — Team manager syntheses (each manager sees all proposals)
  const proposalContents = proposals.map((p) => `### ${p.agentId}\n${p.content}`).join('\n\n');

  const syntheses: DebateEntry[] = [];
  for (const managerId of config.managers) {
    const template = getPromptTemplate(managerId);
    const task = template.stepPrompts.synthesize
      ? template.stepPrompts.synthesize(proposals.map((p) => p.content), config.task)
      : buildSynthesizePrompt(proposals.map((p) => p.content), config.task);

    const result = await invokeAgent(
      { agentId: managerId, task, sessionContext: config.sessionContext },
      session,
      llmProvider,
    );
    syntheses.push({ agentId: managerId, content: result.content });
    logs.push(result.log);
  }

  // Step 3 — Cross-team critiques (each manager critiques other teams' syntheses)
  const critiques: DebateEntry[] = [];
  for (const managerId of config.managers) {
    const template = getPromptTemplate(managerId);
    const task = template.stepPrompts.critique
      ? template.stepPrompts.critique(syntheses.map((s) => s.content))
      : buildCritiquePrompt(syntheses.map((s) => s.content));

    const result = await invokeAgent(
      { agentId: managerId, task, sessionContext: config.sessionContext },
      session,
      llmProvider,
    );
    critiques.push({ agentId: managerId, content: result.content });
    logs.push(result.log);
  }

  // Step 4 — Simon resolution
  const simonTemplate = getPromptTemplate('simon');
  const simonTask = simonTemplate.stepPrompts.resolve
    ? simonTemplate.stepPrompts.resolve(syntheses.map((s) => s.content), critiques.map((c) => c.content), config.task)
    : buildResolvePrompt(syntheses.map((s) => s.content), critiques.map((c) => c.content), config.task);

  const simonResult = await invokeAgent(
    { agentId: 'simon', task: simonTask, sessionContext: config.sessionContext },
    session,
    llmProvider,
  );
  logs.push(simonResult.log);

  return {
    proposals,
    syntheses,
    critiques,
    resolution: { agentId: 'simon', content: simonResult.content },
    logs,
  };
}
