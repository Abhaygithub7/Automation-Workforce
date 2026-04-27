// tests/mcp-pipeline/persistence.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import {
    createInMemoryStore,
    type SessionStore,
    type StoredSession,
} from '../../src/mcp-pipeline/persistence.js';
import { createDebateSession, transitionStatus, appendCritique } from '../../src/mcp-pipeline/session.js';

describe('SessionStore', () => {
    let store: SessionStore;

    beforeEach(() => {
        store = createInMemoryStore();
    });

    it('saves and retrieves a session by ID', async () => {
        const session = createDebateSession({ topic: 'AI trends', targetIcp: 'CMOs' });
        await store.save(session);

        const loaded = await store.getById(session.id);
        expect(loaded).toBeDefined();
        expect(loaded!.id).toBe(session.id);
        expect(loaded!.topic).toBe('AI trends');
    });

    it('returns undefined for non-existent session', async () => {
        const loaded = await store.getById('non-existent');
        expect(loaded).toBeUndefined();
    });

    it('updates an existing session', async () => {
        let session = createDebateSession({ topic: 'Test', targetIcp: 'Devs' });
        await store.save(session);

        session = transitionStatus(session, 'approved');
        session = { ...session, currentDraft: 'Final draft content' };
        await store.save(session);

        const loaded = await store.getById(session.id);
        expect(loaded!.status).toBe('approved');
        expect(loaded!.currentDraft).toBe('Final draft content');
    });

    it('lists all sessions', async () => {
        const s1 = createDebateSession({ topic: 'Topic A', targetIcp: 'ICP A' });
        const s2 = createDebateSession({ topic: 'Topic B', targetIcp: 'ICP B' });
        await store.save(s1);
        await store.save(s2);

        const all = await store.listAll();
        expect(all).toHaveLength(2);
        const topics = all.map(s => s.topic).sort();
        expect(topics).toEqual(['Topic A', 'Topic B']);
    });

    it('lists sessions filtered by status', async () => {
        let s1 = createDebateSession({ topic: 'A', targetIcp: 'X' });
        let s2 = createDebateSession({ topic: 'B', targetIcp: 'Y' });
        s1 = transitionStatus(s1, 'approved');
        s2 = transitionStatus(s2, 'failed');

        await store.save(s1);
        await store.save(s2);

        const approved = await store.listByStatus('approved');
        expect(approved).toHaveLength(1);
        expect(approved[0].topic).toBe('A');
    });

    it('stores critique log and iteration count', async () => {
        let session = createDebateSession({ topic: 'Test', targetIcp: 'Dev' });
        session = appendCritique(session, { passed: false, reasons: ['Missing data'] });
        session = appendCritique(session, { passed: true, reasons: [] });
        await store.save(session);

        const loaded = await store.getById(session.id);
        expect(loaded!.iterationCount).toBe(2);
        expect(loaded!.critiqueLog).toHaveLength(2);
        expect(loaded!.critiqueLog[0].reasons).toContain('Missing data');
    });

    it('stores htmlOutput when present', async () => {
        let session = createDebateSession({ topic: 'Test', targetIcp: 'Dev' });
        session = { ...session, htmlOutput: '<html><body>Test</body></html>' };
        await store.save(session);

        const loaded = await store.getById(session.id);
        expect(loaded!.htmlOutput).toContain('<html>');
    });

    it('stores timestamps for createdAt and updatedAt', async () => {
        const session = createDebateSession({ topic: 'Test', targetIcp: 'Dev' });
        await store.save(session);

        const loaded = await store.getById(session.id);
        expect(loaded!.createdAt).toBeDefined();
        expect(loaded!.updatedAt).toBeDefined();
        expect(loaded!.createdAt).toBeInstanceOf(Date);
    });

    it('counts sessions by status', async () => {
        let s1 = createDebateSession({ topic: 'A', targetIcp: 'X' });
        let s2 = createDebateSession({ topic: 'B', targetIcp: 'Y' });
        let s3 = createDebateSession({ topic: 'C', targetIcp: 'Z' });
        s1 = transitionStatus(s1, 'approved');
        s2 = transitionStatus(s2, 'approved');
        s3 = transitionStatus(s3, 'failed');

        await store.save(s1);
        await store.save(s2);
        await store.save(s3);

        const counts = await store.countByStatus();
        expect(counts.approved).toBe(2);
        expect(counts.failed).toBe(1);
    });
});
