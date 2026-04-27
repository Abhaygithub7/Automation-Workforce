import type { BlogSession } from '../session/blog-session.js';
import type { LLMProvider } from './llm-provider.js';
import { getAgent } from './agent-registry.js';
import { getPromptTemplate } from '../prompts/prompt-registry.js';

export interface AgentInvocation {
  agentId: string;
  task: string;
  sessionContext: Record<string, unknown>;
}

export interface AgentLogEntry {
  agentId: string;
  sessionId: string;
  phase: number;
  timestamp: number;
  tokenUsage?: { inputTokens: number; outputTokens: number };
}

export interface AgentResult {
  content: string;
  log: AgentLogEntry;
}

export async function invokeAgent(
  invocation: AgentInvocation,
  session: BlogSession,
  llmProvider: LLMProvider,
): Promise<AgentResult> {
  const agent = getAgent(invocation.agentId);
  const template = getPromptTemplate(agent.id);

  const systemPrompt = [
    template.systemPrompt,
    '',
    '## Response Format',
    template.outputFormat,
  ].join('\n');

  const userPrompt = [
    `## Task`,
    invocation.task,
    ``,
    `## Session Context`,
    JSON.stringify(invocation.sessionContext, null, 2),
  ].join('\n');

  const response = await llmProvider.complete({
    agentId: agent.id,
    tier: agent.tier,
    systemPrompt,
    userPrompt,
  });

  return {
    content: response.content,
    log: {
      agentId: agent.id,
      sessionId: session.id,
      phase: session.currentPhase,
      timestamp: Date.now(),
      tokenUsage: response.usage,
    },
  };
}
