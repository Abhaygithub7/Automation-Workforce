export interface PerformanceSnapshot {
  blogSessionId: string;
  primaryKeyword: string;
  averagePosition: number;
  ctr: number;
  impressions: number;
  clicks: number;
  recordedAt: Date;
}

export interface DecaySignal {
  type: 'hard' | 'soft';
  trigger: 'position-drop' | 'ctr-collapse' | 'impression-loss' | 'stagnation' | 'content-age';
  description: string;
  severity: 'high' | 'medium' | 'low';
}

export interface RefreshCandidate {
  blogSessionId: string;
  primaryKeyword: string;
  signals: DecaySignal[];
  detectedAt: Date;
}

export interface RefreshQueueEntry {
  id: string;
  candidate: RefreshCandidate;
  status: 'pending' | 'in-progress' | 'completed' | 'retired';
  priority: number;
  createdAt: Date;
}
