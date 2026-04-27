import type { BlogSession } from '../session/blog-session.js';
import type { LLMProvider } from '../agents/llm-provider.js';
import type { DebateResult } from './debate-round.js';
import type { AgentLogEntry } from '../agents/invoke-agent.js';
import type { PipelineServices } from './pipeline-services.js';
import { runDebateRound } from './debate-round.js';
import { getPhaseHandler } from './phase-handler.js';
import { advancePhase, logFinalPhase } from '../session/advance-phase.js';
import { getPhasesForMode } from '../session/phases.js';
import { updateSessionContext } from '../session/session-context.js';
import { extractPhaseContext } from './context-extraction.js';
import { runProceduralPhase } from './procedural-phases.js';

export interface PhaseOutput {
  session: BlogSession;
  phaseNumber: number;
  phaseName: string;
  debate?: DebateResult;
  agentLogs: AgentLogEntry[];
}

export async function runPhase(
  session: BlogSession,
  llmProvider: LLMProvider,
  services?: PipelineServices,
): Promise<PhaseOutput> {
  if (session.status !== 'running') {
    throw new Error(`Cannot run phase: session status is ${session.status}`);
  }

  const handler = getPhaseHandler(session.currentPhase, session.executionMode);
  let debate: DebateResult | undefined;
  let sessionWithContext = session;

  if (handler.type === 'debate') {
    debate = await runDebateRound(
      {
        task: handler.name,
        proposers: handler.proposers,
        managers: handler.managers,
        sessionContext: session.context as unknown as Record<string, unknown>,
      },
      session,
      llmProvider,
    );

    const contextUpdates = extractPhaseContext({
      phase: handler.phase,
      executionMode: session.executionMode,
      resolutionContent: debate.resolution.content,
    });

    if (Object.keys(contextUpdates).length > 0) {
      sessionWithContext = {
        ...session,
        context: updateSessionContext(session.context, contextUpdates),
      };
    }
  } else {
    const contextUpdates = await runProceduralPhase(
      handler.phase,
      session.executionMode,
      session,
      services ?? {},
    );

    if (Object.keys(contextUpdates).length > 0) {
      sessionWithContext = {
        ...session,
        context: updateSessionContext(session.context, contextUpdates),
      };
    }
  }

  const phases = getPhasesForMode(sessionWithContext.executionMode);
  const finalPhase = phases[phases.length - 1].phase;
  const isFinalPhase = sessionWithContext.currentPhase >= finalPhase;

  const advancedSession = isFinalPhase
    ? logFinalPhase(sessionWithContext)
    : advancePhase(sessionWithContext);

  return {
    session: advancedSession,
    phaseNumber: handler.phase,
    phaseName: handler.name,
    debate,
    agentLogs: debate?.logs ?? [],
  };
}
