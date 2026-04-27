import type { BlogSession } from '../session/blog-session.js';
import type { LLMProvider } from '../agents/llm-provider.js';
import type { PipelineServices } from './pipeline-services.js';
import { completeSession, failSession } from '../session/blog-session.js';
import { getPhasesForMode } from '../session/phases.js';
import { runPhase, type PhaseOutput } from './run-phase.js';

export interface PipelineOptions {
  onPhaseComplete?: (output: PhaseOutput) => void;
  services?: PipelineServices;
}

export interface PipelineResult {
  session: BlogSession;
  phaseOutputs: PhaseOutput[];
}

export async function runPipeline(
  session: BlogSession,
  llmProvider: LLMProvider,
  options?: PipelineOptions,
): Promise<PipelineResult> {
  const phases = getPhasesForMode(session.executionMode);
  const phaseOutputs: PhaseOutput[] = [];
  let currentSession = session;

  for (let i = 0; i < phases.length; i++) {
    try {
      const output = await runPhase(currentSession, llmProvider, options?.services);
      phaseOutputs.push(output);
      currentSession = output.session;
      options?.onPhaseComplete?.(output);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      currentSession = failSession(currentSession, `Phase ${i} failed: ${message}`);
      return { session: currentSession, phaseOutputs };
    }
  }

  currentSession = completeSession(currentSession);
  return { session: currentSession, phaseOutputs };
}
