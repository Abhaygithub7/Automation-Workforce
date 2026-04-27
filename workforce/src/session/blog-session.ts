import { createSessionContext, type SessionContext } from './session-context.js';

export type SessionStatus = 'running' | 'completed' | 'failed';
export type ExecutionMode = 'new_blog' | 'content_refresh';

export interface PhaseLogEntry {
  phase: number;
  name: string;
  timestamp: number;
  snapshot: Record<string, unknown>;
}

export interface BlogSession {
  id: string;
  clientId: string;
  status: SessionStatus;
  executionMode: ExecutionMode;
  currentPhase: number;
  phaseLog: PhaseLogEntry[];
  context: SessionContext;
  createdAt: number;
  failureReason?: string;
}

interface CreateBlogSessionInput {
  clientId: string;
  executionMode?: ExecutionMode;
}

let sessionCounter = 0;

export function createBlogSession(input: CreateBlogSessionInput): BlogSession {
  sessionCounter++;
  return {
    id: `session-${Date.now()}-${sessionCounter}`,
    clientId: input.clientId,
    status: 'running',
    executionMode: input.executionMode ?? 'new_blog',
    currentPhase: 0,
    phaseLog: [],
    context: createSessionContext(),
    createdAt: Date.now(),
  };
}

export function completeSession(session: BlogSession): BlogSession {
  if (session.status !== 'running') {
    throw new Error(`Cannot complete session: status is ${session.status}`);
  }
  return { ...session, status: 'completed' };
}

export function failSession(session: BlogSession, reason: string): BlogSession {
  if (session.status !== 'running') {
    throw new Error(`Cannot fail session: status is ${session.status}`);
  }
  return { ...session, status: 'failed', failureReason: reason };
}
