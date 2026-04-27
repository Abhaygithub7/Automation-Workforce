import type { BlogSession, PhaseLogEntry } from './blog-session.js';
import { getPhasesForMode } from './phases.js';

function buildPhaseLogEntry(session: BlogSession): PhaseLogEntry {
  const phases = getPhasesForMode(session.executionMode);
  const currentPhaseDef = phases[session.currentPhase];
  return {
    phase: currentPhaseDef.phase,
    name: currentPhaseDef.name,
    timestamp: Date.now(),
    snapshot: {},
  };
}

export function advancePhase(session: BlogSession): BlogSession {
  if (session.status !== 'running') {
    throw new Error(`Cannot advance phase: session status is ${session.status}`);
  }

  const phases = getPhasesForMode(session.executionMode);
  const finalPhase = phases[phases.length - 1].phase;

  if (session.currentPhase >= finalPhase) {
    throw new Error(`Cannot advance past final phase ${finalPhase}`);
  }

  return {
    ...session,
    currentPhase: session.currentPhase + 1,
    phaseLog: [...session.phaseLog, buildPhaseLogEntry(session)],
  };
}

export function logFinalPhase(session: BlogSession): BlogSession {
  if (session.status !== 'running') {
    throw new Error(`Cannot log phase: session status is ${session.status}`);
  }

  return {
    ...session,
    phaseLog: [...session.phaseLog, buildPhaseLogEntry(session)],
  };
}
