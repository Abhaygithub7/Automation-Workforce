import { describe, it, expect } from 'vitest';
import {
  getPhaseHandler,
  type PhaseHandler,
} from '../../src/orchestration/phase-handler.js';

describe('Phase Handler Registry', () => {
  describe('getPhaseHandler', () => {
    it('returns a handler for phase 0 (new_blog)', () => {
      const handler = getPhaseHandler(0, 'new_blog');
      expect(handler).toBeDefined();
      expect(handler.phase).toBe(0);
      expect(handler.name).toBe('Session Initialization');
      expect(handler.type).toBe('procedural');
    });

    it('returns a handler for phase 2 with debate type (new_blog)', () => {
      const handler = getPhaseHandler(2, 'new_blog');
      expect(handler.phase).toBe(2);
      expect(handler.name).toBe('Keyword Selection & Intent Definition');
      expect(handler.type).toBe('debate');
    });

    it('returns debate config with proposers and managers for debate phases', () => {
      const handler = getPhaseHandler(2, 'new_blog');
      if (handler.type !== 'debate') throw new Error('Expected debate handler');

      expect(handler.proposers.length).toBeGreaterThanOrEqual(1);
      expect(handler.managers.length).toBeGreaterThanOrEqual(1);
      expect(handler.proposers).toContain('keyword-strategist');
      expect(handler.managers).toContain('seo-manager');
    });

    it('returns a handler for phase 4 Strategic Roundtable (new_blog)', () => {
      const handler = getPhaseHandler(4, 'new_blog');
      expect(handler.phase).toBe(4);
      expect(handler.name).toBe('Strategic Roundtable');
      expect(handler.type).toBe('debate');

      if (handler.type !== 'debate') throw new Error('Expected debate handler');
      // Strategic roundtable includes all team managers + key specialists
      expect(handler.managers).toContain('seo-manager');
      expect(handler.managers).toContain('editorial-manager');
      expect(handler.managers).toContain('marketing-manager');
      expect(handler.managers).toContain('image-manager');
      expect(handler.proposers).toContain('differentiation-strategist');
      expect(handler.proposers).toContain('icp-specialist');
    });

    it('returns handlers for all 13 new_blog phases', () => {
      for (let i = 0; i <= 12; i++) {
        const handler = getPhaseHandler(i, 'new_blog');
        expect(handler).toBeDefined();
        expect(handler.phase).toBe(i);
      }
    });

    it('returns handlers for all 8 content_refresh phases', () => {
      for (let i = 0; i <= 7; i++) {
        const handler = getPhaseHandler(i, 'content_refresh');
        expect(handler).toBeDefined();
        expect(handler.phase).toBe(i);
      }
    });

    it('throws for an invalid phase number', () => {
      expect(() => getPhaseHandler(99, 'new_blog')).toThrow(
        'No handler for phase 99 in new_blog mode'
      );
    });

    it('returns procedural type for non-debate phases', () => {
      // Phase 0 (init), 1 (knowledge retrieval), 12 (JSON export) are procedural
      expect(getPhaseHandler(0, 'new_blog').type).toBe('procedural');
      expect(getPhaseHandler(1, 'new_blog').type).toBe('procedural');
      expect(getPhaseHandler(12, 'new_blog').type).toBe('procedural');
    });

    it('returns phase 11 validation as procedural (auditors, not debate)', () => {
      const handler = getPhaseHandler(11, 'new_blog');
      expect(handler.type).toBe('procedural');
      expect(handler.name).toBe('Validation Phase');
    });
  });
});
