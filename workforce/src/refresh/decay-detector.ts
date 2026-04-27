import type { PerformanceSnapshot, DecaySignal } from './types.js';

// Hard trigger thresholds
const POSITION_DROP_THRESHOLD = 5;
const CTR_COLLAPSE_RATIO = 0.5;
const IMPRESSION_LOSS_RATIO = 0.4;

// Soft trigger thresholds
const STAGNATION_DAYS = 60;
const STAGNATION_POSITION_TOLERANCE = 1;
const CONTENT_AGE_MONTHS = 12;

export interface DecayDetectorInput {
  current: PerformanceSnapshot;
  previous: PerformanceSnapshot;
  publishDate: Date;
}

export function detectDecay(input: DecayDetectorInput): DecaySignal[] {
  const { current, previous, publishDate } = input;
  const signals: DecaySignal[] = [];

  // Hard: Position drop (higher number = worse position)
  const positionDelta = current.averagePosition - previous.averagePosition;
  if (positionDelta >= POSITION_DROP_THRESHOLD) {
    signals.push({
      type: 'hard',
      trigger: 'position-drop',
      description: `Average position dropped by ${positionDelta.toFixed(1)} (from ${previous.averagePosition} to ${current.averagePosition})`,
      severity: 'high',
    });
  }

  // Hard: CTR collapse
  if (previous.ctr > 0 && current.ctr < previous.ctr * CTR_COLLAPSE_RATIO) {
    signals.push({
      type: 'hard',
      trigger: 'ctr-collapse',
      description: `CTR collapsed to ${(current.ctr * 100).toFixed(1)}% from ${(previous.ctr * 100).toFixed(1)}% (below 50% threshold)`,
      severity: 'high',
    });
  }

  // Hard: Impression loss
  if (previous.impressions > 0) {
    const impressionDecline = (previous.impressions - current.impressions) / previous.impressions;
    if (impressionDecline >= IMPRESSION_LOSS_RATIO) {
      signals.push({
        type: 'hard',
        trigger: 'impression-loss',
        description: `Impressions declined by ${(impressionDecline * 100).toFixed(0)}% (from ${previous.impressions} to ${current.impressions})`,
        severity: 'high',
      });
    }
  }

  // Soft: Stagnation
  const daysBetween = Math.floor((current.recordedAt.getTime() - previous.recordedAt.getTime()) / (24 * 60 * 60 * 1000));
  const positionChange = Math.abs(current.averagePosition - previous.averagePosition);
  if (daysBetween >= STAGNATION_DAYS && positionChange <= STAGNATION_POSITION_TOLERANCE) {
    signals.push({
      type: 'soft',
      trigger: 'stagnation',
      description: `Position unchanged (±${STAGNATION_POSITION_TOLERANCE}) for ${daysBetween} days`,
      severity: 'medium',
    });
  }

  // Soft: Content age
  const ageMs = current.recordedAt.getTime() - publishDate.getTime();
  const ageMonths = ageMs / (30 * 24 * 60 * 60 * 1000);
  if (ageMonths >= CONTENT_AGE_MONTHS) {
    signals.push({
      type: 'soft',
      trigger: 'content-age',
      description: `Content is ${Math.floor(ageMonths)} months old (threshold: ${CONTENT_AGE_MONTHS} months)`,
      severity: 'low',
    });
  }

  return signals;
}
