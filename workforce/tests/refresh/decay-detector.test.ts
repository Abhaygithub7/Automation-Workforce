import { describe, it, expect } from 'vitest';
import { detectDecay } from '../../src/refresh/decay-detector.js';
import type { PerformanceSnapshot } from '../../src/refresh/types.js';

function makeSnapshot(overrides?: Partial<PerformanceSnapshot>): PerformanceSnapshot {
  return {
    blogSessionId: 'session-1',
    primaryKeyword: 'AI tools',
    averagePosition: 5,
    ctr: 0.08,
    impressions: 1000,
    clicks: 80,
    recordedAt: new Date('2026-02-17'),
    ...overrides,
  };
}

const RECENT_PUBLISH = new Date('2026-01-01');
const OLD_PUBLISH = new Date('2024-12-01'); // 14+ months old

describe('detectDecay', () => {
  it('returns empty array when no decay detected', () => {
    const current = makeSnapshot();
    const previous = makeSnapshot({ recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals).toEqual([]);
  });

  // --- Hard triggers ---

  it('detects position drop of 5+ positions', () => {
    const current = makeSnapshot({ averagePosition: 12 });
    const previous = makeSnapshot({ averagePosition: 5, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'position-drop')).toBe(true);
    expect(signals.find((s) => s.trigger === 'position-drop')!.type).toBe('hard');
    expect(signals.find((s) => s.trigger === 'position-drop')!.severity).toBe('high');
  });

  it('does not trigger position drop for less than 5 positions', () => {
    const current = makeSnapshot({ averagePosition: 9 });
    const previous = makeSnapshot({ averagePosition: 5, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'position-drop')).toBe(false);
  });

  it('detects CTR collapse below 50% of previous', () => {
    const current = makeSnapshot({ ctr: 0.03 });
    const previous = makeSnapshot({ ctr: 0.08, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'ctr-collapse')).toBe(true);
    expect(signals.find((s) => s.trigger === 'ctr-collapse')!.severity).toBe('high');
  });

  it('does not trigger CTR collapse when CTR is above 50% of previous', () => {
    const current = makeSnapshot({ ctr: 0.05 });
    const previous = makeSnapshot({ ctr: 0.08, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'ctr-collapse')).toBe(false);
  });

  it('detects impression loss of 40%+', () => {
    const current = makeSnapshot({ impressions: 500 });
    const previous = makeSnapshot({ impressions: 1000, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'impression-loss')).toBe(true);
    expect(signals.find((s) => s.trigger === 'impression-loss')!.severity).toBe('high');
  });

  it('does not trigger impression loss below 40%', () => {
    const current = makeSnapshot({ impressions: 700 });
    const previous = makeSnapshot({ impressions: 1000, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'impression-loss')).toBe(false);
  });

  // --- Soft triggers ---

  it('detects stagnation when position unchanged for 60+ days', () => {
    const current = makeSnapshot({ averagePosition: 5, recordedAt: new Date('2026-04-20') });
    const previous = makeSnapshot({ averagePosition: 5, recordedAt: new Date('2026-02-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'stagnation')).toBe(true);
    expect(signals.find((s) => s.trigger === 'stagnation')!.type).toBe('soft');
    expect(signals.find((s) => s.trigger === 'stagnation')!.severity).toBe('medium');
  });

  it('detects content age over 12 months', () => {
    const current = makeSnapshot();
    const previous = makeSnapshot({ recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: OLD_PUBLISH });

    expect(signals.some((s) => s.trigger === 'content-age')).toBe(true);
    expect(signals.find((s) => s.trigger === 'content-age')!.type).toBe('soft');
    expect(signals.find((s) => s.trigger === 'content-age')!.severity).toBe('low');
  });

  it('does not trigger content age for blogs under 12 months', () => {
    const current = makeSnapshot();
    const previous = makeSnapshot({ recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: RECENT_PUBLISH });

    expect(signals.some((s) => s.trigger === 'content-age')).toBe(false);
  });

  // --- Multiple signals ---

  it('detects multiple signals at once', () => {
    const current = makeSnapshot({ averagePosition: 15, ctr: 0.01, impressions: 200 });
    const previous = makeSnapshot({ averagePosition: 5, ctr: 0.08, impressions: 1000, recordedAt: new Date('2026-01-17') });

    const signals = detectDecay({ current, previous, publishDate: OLD_PUBLISH });

    expect(signals.length).toBeGreaterThanOrEqual(3);
    expect(signals.some((s) => s.trigger === 'position-drop')).toBe(true);
    expect(signals.some((s) => s.trigger === 'ctr-collapse')).toBe(true);
    expect(signals.some((s) => s.trigger === 'impression-loss')).toBe(true);
  });
});
