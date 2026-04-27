import { describe, it, expect, beforeEach } from 'vitest';
import {
  createInMemoryRepository,
  type BlogSessionRecord,
  type PhaseRecord,
  type AgentLogRecord,
  type ClientRecord,
  type DatabaseRepository,
} from '../../src/database/repository.js';

describe('DatabaseRepository (in-memory)', () => {
  let repo: DatabaseRepository;

  beforeEach(() => {
    repo = createInMemoryRepository();
  });

  // --- Clients ---

  describe('clients', () => {
    it('creates and retrieves a client', async () => {
      const client = await repo.createClient({
        name: 'Acme Corp',
        domain: 'acme.com',
      });

      expect(client.id).toBeDefined();
      expect(client.name).toBe('Acme Corp');
      expect(client.domain).toBe('acme.com');
      expect(client.createdAt).toBeInstanceOf(Date);

      const found = await repo.getClient(client.id);
      expect(found).toEqual(client);
    });

    it('returns null for unknown client id', async () => {
      const found = await repo.getClient('nonexistent');
      expect(found).toBeNull();
    });

    it('finds client by domain', async () => {
      await repo.createClient({ name: 'Acme Corp', domain: 'acme.com' });
      const found = await repo.getClientByDomain('acme.com');
      expect(found).not.toBeNull();
      expect(found!.name).toBe('Acme Corp');
    });

    it('enforces unique domain', async () => {
      await repo.createClient({ name: 'Acme Corp', domain: 'acme.com' });
      await expect(
        repo.createClient({ name: 'Acme 2', domain: 'acme.com' }),
      ).rejects.toThrow('domain');
    });
  });

  // --- Blog Sessions ---

  describe('blog sessions', () => {
    let clientId: string;

    beforeEach(async () => {
      const client = await repo.createClient({ name: 'Acme', domain: 'acme.com' });
      clientId = client.id;
    });

    it('creates and retrieves a blog session', async () => {
      const session = await repo.createBlogSession({
        clientId,
        executionMode: 'new',
      });

      expect(session.id).toBeDefined();
      expect(session.clientId).toBe(clientId);
      expect(session.status).toBe('running');
      expect(session.executionMode).toBe('new');
      expect(session.createdAt).toBeInstanceOf(Date);

      const found = await repo.getBlogSession(session.id);
      expect(found).toEqual(session);
    });

    it('returns null for unknown session id', async () => {
      const found = await repo.getBlogSession('nonexistent');
      expect(found).toBeNull();
    });

    it('updates session status', async () => {
      const session = await repo.createBlogSession({
        clientId,
        executionMode: 'new',
      });

      const updated = await repo.updateBlogSession(session.id, {
        status: 'completed',
        finalMarkdown: '# Blog Post',
        finalJson: { title: 'Test' },
      });

      expect(updated.status).toBe('completed');
      expect(updated.finalMarkdown).toBe('# Blog Post');
      expect(updated.finalJson).toEqual({ title: 'Test' });
    });

    it('lists sessions by client', async () => {
      await repo.createBlogSession({ clientId, executionMode: 'new' });
      await repo.createBlogSession({ clientId, executionMode: 'refresh' });

      const sessions = await repo.listBlogSessions(clientId);
      expect(sessions).toHaveLength(2);
    });

    it('stores keyword cluster and differentiation angle', async () => {
      const session = await repo.createBlogSession({
        clientId,
        executionMode: 'new',
      });

      const updated = await repo.updateBlogSession(session.id, {
        keywordCluster: 'ai blog generation',
        differentiationAngle: 'structured debate orchestration',
      });

      expect(updated.keywordCluster).toBe('ai blog generation');
      expect(updated.differentiationAngle).toBe('structured debate orchestration');
    });
  });

  // --- Phase Records ---

  describe('phase records', () => {
    let sessionId: string;

    beforeEach(async () => {
      const client = await repo.createClient({ name: 'Acme', domain: 'acme.com' });
      const session = await repo.createBlogSession({
        clientId: client.id,
        executionMode: 'new',
      });
      sessionId = session.id;
    });

    it('saves and retrieves a phase snapshot', async () => {
      const phase = await repo.savePhase({
        sessionId,
        phaseName: 'Keyword Selection',
        phaseOrder: 2,
        workspaceStateMarkdown: '## Keywords\nPrimary: ai blog generation',
      });

      expect(phase.id).toBeDefined();
      expect(phase.sessionId).toBe(sessionId);
      expect(phase.phaseName).toBe('Keyword Selection');
      expect(phase.phaseOrder).toBe(2);

      const phases = await repo.getPhases(sessionId);
      expect(phases).toHaveLength(1);
      expect(phases[0].phaseName).toBe('Keyword Selection');
    });

    it('retrieves phases in order', async () => {
      await repo.savePhase({ sessionId, phaseName: 'Phase 2', phaseOrder: 2, workspaceStateMarkdown: '' });
      await repo.savePhase({ sessionId, phaseName: 'Phase 0', phaseOrder: 0, workspaceStateMarkdown: '' });
      await repo.savePhase({ sessionId, phaseName: 'Phase 1', phaseOrder: 1, workspaceStateMarkdown: '' });

      const phases = await repo.getPhases(sessionId);
      expect(phases.map((p) => p.phaseOrder)).toEqual([0, 1, 2]);
    });
  });

  // --- Agent Logs ---

  describe('agent logs', () => {
    let sessionId: string;

    beforeEach(async () => {
      const client = await repo.createClient({ name: 'Acme', domain: 'acme.com' });
      const session = await repo.createBlogSession({
        clientId: client.id,
        executionMode: 'new',
      });
      sessionId = session.id;
    });

    it('saves and retrieves agent log entries', async () => {
      const log = await repo.saveAgentLog({
        sessionId,
        agentName: 'keyword-strategist',
        teamName: 'seo',
        phaseName: 'Keyword Selection',
        inputSummary: 'Select primary keyword',
        outputMarkdown: '## Keyword Strategist\nPrimary: ai blog generation',
        tokenUsagePrompt: 500,
        tokenUsageCompletion: 200,
        executionTimeMs: 1500,
        status: 'success',
      });

      expect(log.id).toBeDefined();
      expect(log.agentName).toBe('keyword-strategist');
      expect(log.tokenUsagePrompt).toBe(500);

      const logs = await repo.getAgentLogs(sessionId);
      expect(logs).toHaveLength(1);
    });

    it('filters agent logs by phase', async () => {
      await repo.saveAgentLog({
        sessionId,
        agentName: 'keyword-strategist',
        teamName: 'seo',
        phaseName: 'Keyword Selection',
        status: 'success',
      });
      await repo.saveAgentLog({
        sessionId,
        agentName: 'simon',
        teamName: 'orchestration',
        phaseName: 'Strategic Roundtable',
        status: 'success',
      });

      const logs = await repo.getAgentLogsByPhase(sessionId, 'Keyword Selection');
      expect(logs).toHaveLength(1);
      expect(logs[0].agentName).toBe('keyword-strategist');
    });

    it('calculates total token usage for a session', async () => {
      await repo.saveAgentLog({
        sessionId,
        agentName: 'agent-1',
        teamName: 'seo',
        phaseName: 'Phase 1',
        tokenUsagePrompt: 500,
        tokenUsageCompletion: 200,
        status: 'success',
      });
      await repo.saveAgentLog({
        sessionId,
        agentName: 'agent-2',
        teamName: 'editorial',
        phaseName: 'Phase 2',
        tokenUsagePrompt: 300,
        tokenUsageCompletion: 150,
        status: 'success',
      });

      const totals = await repo.getSessionTokenUsage(sessionId);
      expect(totals.totalPromptTokens).toBe(800);
      expect(totals.totalCompletionTokens).toBe(350);
      expect(totals.totalTokens).toBe(1150);
    });
  });
});
