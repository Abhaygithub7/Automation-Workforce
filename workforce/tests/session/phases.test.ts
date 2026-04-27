import { describe, it, expect } from 'vitest';
import {
  NEW_BLOG_PHASES,
  CONTENT_REFRESH_PHASES,
  getPhasesForMode,
} from '../../src/session/phases.js';

describe('Phase Definitions', () => {
  describe('NEW_BLOG_PHASES', () => {
    it('has 14 phases (0 through 13)', () => {
      expect(NEW_BLOG_PHASES).toHaveLength(14);
    });

    it('starts with Session Initialization at phase 0', () => {
      expect(NEW_BLOG_PHASES[0]).toEqual({
        phase: 0,
        name: 'Session Initialization',
      });
    });

    it('ends with Webflow Publish at phase 13', () => {
      expect(NEW_BLOG_PHASES[13]).toEqual({
        phase: 13,
        name: 'Webflow Publish',
      });
    });

    it('has sequential phase numbers', () => {
      NEW_BLOG_PHASES.forEach((p, i) => {
        expect(p.phase).toBe(i);
      });
    });
  });

  describe('CONTENT_REFRESH_PHASES', () => {
    it('has 8 phases (0 through 7)', () => {
      expect(CONTENT_REFRESH_PHASES).toHaveLength(8);
    });

    it('starts with Refresh Session Initialization at phase 0', () => {
      expect(CONTENT_REFRESH_PHASES[0]).toEqual({
        phase: 0,
        name: 'Refresh Session Initialization',
      });
    });

    it('ends with JSON Export & Session Closure at phase 7', () => {
      expect(CONTENT_REFRESH_PHASES[7]).toEqual({
        phase: 7,
        name: 'JSON Export & Session Closure',
      });
    });
  });

  describe('getPhasesForMode', () => {
    it('returns new blog phases for new_blog mode', () => {
      expect(getPhasesForMode('new_blog')).toBe(NEW_BLOG_PHASES);
    });

    it('returns refresh phases for content_refresh mode', () => {
      expect(getPhasesForMode('content_refresh')).toBe(CONTENT_REFRESH_PHASES);
    });
  });
});
