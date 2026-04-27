import type { LLMProvider } from './agents/llm-provider.js';
import type { ExecutionMode, BlogSession } from './session/blog-session.js';
import type { PhaseOutput } from './orchestration/run-phase.js';
import type { PipelineServices } from './orchestration/pipeline-services.js';
import { createBlogSession } from './session/blog-session.js';
import { runPipeline } from './orchestration/run-pipeline.js';

export interface GenerateBlogInput {
  clientId: string;
  executionMode?: ExecutionMode;
  llmProvider: LLMProvider;
  services?: PipelineServices;
  onPhaseComplete?: (output: PhaseOutput) => void;
}

export interface GenerateBlogResult {
  session: BlogSession;
  phaseOutputs: PhaseOutput[];
}

export async function generateBlog(input: GenerateBlogInput): Promise<GenerateBlogResult> {
  const session = createBlogSession({
    clientId: input.clientId,
    executionMode: input.executionMode,
  });

  const result = await runPipeline(session, input.llmProvider, {
    onPhaseComplete: input.onPhaseComplete,
    services: input.services,
  });

  return {
    session: result.session,
    phaseOutputs: result.phaseOutputs,
  };
}

// Re-export key types and utilities for consumers
export type { LLMProvider, LLMRequest, LLMResponse } from './agents/llm-provider.js';
export type { BlogSession, SessionStatus, ExecutionMode } from './session/blog-session.js';
export type { SessionContext } from './session/session-context.js';
export type { PhaseOutput } from './orchestration/run-phase.js';
export type { DebateResult } from './orchestration/debate-round.js';
export type { BlogJson } from './export/json-export.js';
export type { ValidationResult, AuditResult } from './session/session-context.js';
export type { PipelineServices } from './orchestration/pipeline-services.js';
export { createFakeLLMProvider } from './agents/fake-llm-provider.js';
export { generateBlogJson } from './export/json-export.js';
export { runValidation } from './validation/run-validation.js';
