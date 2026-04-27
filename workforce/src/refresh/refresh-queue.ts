import { randomUUID } from 'crypto';
import type { RefreshCandidate, RefreshQueueEntry, DecaySignal } from './types.js';

export interface RefreshQueue {
  enqueue(candidate: RefreshCandidate): Promise<RefreshQueueEntry>;
  dequeue(): Promise<RefreshQueueEntry | null>;
  complete(id: string): Promise<void>;
  retire(id: string): Promise<void>;
  listPending(): Promise<RefreshQueueEntry[]>;
  getEntry(id: string): Promise<RefreshQueueEntry | null>;
}

const SEVERITY_SCORES: Record<DecaySignal['severity'], number> = {
  high: 10,
  medium: 5,
  low: 2,
};

export function computePriority(signals: DecaySignal[]): number {
  return signals.reduce((sum, s) => sum + SEVERITY_SCORES[s.severity], 0);
}

export function createInMemoryRefreshQueue(): RefreshQueue {
  const entries = new Map<string, RefreshQueueEntry>();

  return {
    async enqueue(candidate) {
      const entry: RefreshQueueEntry = {
        id: randomUUID(),
        candidate,
        status: 'pending',
        priority: computePriority(candidate.signals),
        createdAt: new Date(),
      };
      entries.set(entry.id, entry);
      return entry;
    },

    async dequeue() {
      const pending = Array.from(entries.values())
        .filter((e) => e.status === 'pending')
        .sort((a, b) => b.priority - a.priority);

      if (pending.length === 0) return null;

      const entry = pending[0];
      entry.status = 'in-progress';
      entries.set(entry.id, entry);
      return entry;
    },

    async complete(id) {
      const entry = entries.get(id);
      if (!entry) throw new Error(`Entry not found: ${id}`);
      entry.status = 'completed';
      entries.set(id, entry);
    },

    async retire(id) {
      const entry = entries.get(id);
      if (!entry) throw new Error(`Entry not found: ${id}`);
      entry.status = 'retired';
      entries.set(id, entry);
    },

    async listPending() {
      return Array.from(entries.values())
        .filter((e) => e.status === 'pending')
        .sort((a, b) => b.priority - a.priority);
    },

    async getEntry(id) {
      return entries.get(id) ?? null;
    },
  };
}
