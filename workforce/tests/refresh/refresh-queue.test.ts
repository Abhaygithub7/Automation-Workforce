import { describe, it, expect } from 'vitest';
import { createInMemoryRefreshQueue, computePriority } from '../../src/refresh/refresh-queue.js';
import type { RefreshCandidate, DecaySignal } from '../../src/refresh/types.js';

function makeCandidate(overrides?: Partial<RefreshCandidate>): RefreshCandidate {
  return {
    blogSessionId: 'session-1',
    primaryKeyword: 'AI tools',
    signals: [
      { type: 'hard', trigger: 'position-drop', description: 'Dropped 7 positions', severity: 'high' },
    ],
    detectedAt: new Date('2026-02-17'),
    ...overrides,
  };
}

describe('computePriority', () => {
  it('scores high=10, medium=5, low=2', () => {
    const signals: DecaySignal[] = [
      { type: 'hard', trigger: 'position-drop', description: 'Drop', severity: 'high' },
      { type: 'soft', trigger: 'stagnation', description: 'Stale', severity: 'medium' },
      { type: 'soft', trigger: 'content-age', description: 'Old', severity: 'low' },
    ];

    expect(computePriority(signals)).toBe(17); // 10 + 5 + 2
  });

  it('returns 0 for empty signals', () => {
    expect(computePriority([])).toBe(0);
  });
});

describe('createInMemoryRefreshQueue', () => {
  it('enqueues a candidate and retrieves it by id', async () => {
    const queue = createInMemoryRefreshQueue();

    const entry = await queue.enqueue(makeCandidate());

    expect(entry.id).toBeTruthy();
    expect(entry.status).toBe('pending');
    expect(entry.priority).toBe(10); // 1 high signal

    const retrieved = await queue.getEntry(entry.id);
    expect(retrieved).not.toBeNull();
    expect(retrieved!.id).toBe(entry.id);
  });

  it('dequeues highest priority entry first', async () => {
    const queue = createInMemoryRefreshQueue();

    await queue.enqueue(makeCandidate({
      blogSessionId: 'low-priority',
      signals: [{ type: 'soft', trigger: 'content-age', description: 'Old', severity: 'low' }],
    }));
    await queue.enqueue(makeCandidate({
      blogSessionId: 'high-priority',
      signals: [
        { type: 'hard', trigger: 'position-drop', description: 'Drop', severity: 'high' },
        { type: 'hard', trigger: 'ctr-collapse', description: 'CTR', severity: 'high' },
      ],
    }));

    const dequeued = await queue.dequeue();

    expect(dequeued).not.toBeNull();
    expect(dequeued!.candidate.blogSessionId).toBe('high-priority');
    expect(dequeued!.status).toBe('in-progress');
  });

  it('returns null when dequeuing from empty queue', async () => {
    const queue = createInMemoryRefreshQueue();

    const dequeued = await queue.dequeue();

    expect(dequeued).toBeNull();
  });

  it('marks entry as completed', async () => {
    const queue = createInMemoryRefreshQueue();
    const entry = await queue.enqueue(makeCandidate());

    await queue.complete(entry.id);

    const retrieved = await queue.getEntry(entry.id);
    expect(retrieved!.status).toBe('completed');
  });

  it('marks entry as retired', async () => {
    const queue = createInMemoryRefreshQueue();
    const entry = await queue.enqueue(makeCandidate());

    await queue.retire(entry.id);

    const retrieved = await queue.getEntry(entry.id);
    expect(retrieved!.status).toBe('retired');
  });

  it('listPending returns only pending entries sorted by priority', async () => {
    const queue = createInMemoryRefreshQueue();

    const low = await queue.enqueue(makeCandidate({
      blogSessionId: 'low',
      signals: [{ type: 'soft', trigger: 'content-age', description: 'Old', severity: 'low' }],
    }));
    await queue.enqueue(makeCandidate({
      blogSessionId: 'high',
      signals: [{ type: 'hard', trigger: 'position-drop', description: 'Drop', severity: 'high' }],
    }));
    await queue.complete(low.id); // no longer pending

    const pending = await queue.listPending();

    expect(pending).toHaveLength(1);
    expect(pending[0].candidate.blogSessionId).toBe('high');
  });

  it('dequeue skips completed and retired entries', async () => {
    const queue = createInMemoryRefreshQueue();

    const entry1 = await queue.enqueue(makeCandidate({ blogSessionId: 'completed-one' }));
    const entry2 = await queue.enqueue(makeCandidate({ blogSessionId: 'retired-one' }));
    await queue.enqueue(makeCandidate({ blogSessionId: 'pending-one' }));

    await queue.complete(entry1.id);
    await queue.retire(entry2.id);

    const dequeued = await queue.dequeue();

    expect(dequeued!.candidate.blogSessionId).toBe('pending-one');
  });

  it('returns null for unknown entry id', async () => {
    const queue = createInMemoryRefreshQueue();

    const retrieved = await queue.getEntry('nonexistent');

    expect(retrieved).toBeNull();
  });
});
