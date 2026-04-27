#!/usr/bin/env node
// src/mcp-pipeline/server.ts — Express + SSE dashboard server
//
// Usage: npx tsx workforce/src/mcp-pipeline/server.ts
// Opens at: http://localhost:3000

import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import express from 'express';
import { loadConfig } from './config.js';
import { createOpenRouterProvider } from './openrouter.js';
import { createRealFirecrawlClient } from './mcp-clients.js';
import { runPipeline, type PipelineDeps } from './simon.js';
import type { PipelineLogger } from './logger.js';
import { createInMemoryStore } from './persistence.js';
import { randomUUID } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../../.env') });

const app = express();
app.use(express.json());

// Session store (in-memory for now, swap to postgres with createPostgresStore)
const store = createInMemoryStore();

// Serve dashboard
app.get('/', (_req, res) => {
    const html = readFileSync(resolve(__dirname, 'dashboard.html'), 'utf-8');
    res.type('html').send(html);
});

// List past sessions
app.get('/api/sessions', async (_req, res) => {
    const sessions = await store.listAll();
    res.json(sessions.map(s => ({
        id: s.id,
        topic: s.topic,
        targetIcp: s.targetIcp,
        status: s.status,
        iterations: s.iterationCount,
        createdAt: s.createdAt,
        hasDraft: !!s.currentDraft,
        hasHtml: !!s.htmlOutput,
    })));
});

// Get a single session (for viewing draft/html)
app.get('/api/sessions/:id', async (req, res) => {
    const session = await store.getById(req.params.id);
    if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
    }
    res.json({
        id: session.id,
        topic: session.topic,
        targetIcp: session.targetIcp,
        status: session.status,
        iterations: session.iterationCount,
        draft: session.currentDraft || '',
        htmlOutput: session.htmlOutput || '',
        critiqueLog: session.critiqueLog,
        createdAt: session.createdAt,
    });
});

// Pipeline SSE endpoint
app.post('/api/run', (req, res) => {
    const { topic, targetIcp, companyDomain, supabaseMcpUrl } = req.body;
    if (!topic) {
        res.status(400).json({ error: 'topic is required' });
        return;
    }

    // SSE headers
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
    });

    const send = (event: string, data: unknown) => {
        if (!res.destroyed) {
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        }
    };

    const traceId = randomUUID().slice(0, 8);
    send('trace', { traceId });

    // Create SSE-streaming logger
    const logger: PipelineLogger = {
        info: (agent, message, meta) => {
            send('agent', { agent, level: 'info', message, ...(meta || {}) });
        },
        warn: (agent, message, meta) => {
            send('agent', { agent, level: 'warn', message, ...(meta || {}) });
        },
        success: (agent, message, meta) => {
            send('agent', { agent, level: 'success', message, ...(meta || {}) });
        },
        error: (agent, message, meta) => {
            send('agent', { agent, level: 'error', message, ...(meta || {}) });
        },
    };

    // Load config and create real deps
    const cfg = loadConfig();
    const provider = createOpenRouterProvider({ apiKey: cfg.openRouter.apiKey, models: cfg.openRouter.models });
    const firecrawl = createRealFirecrawlClient({ apiKey: cfg.firecrawl.apiKey });

    const deps: PipelineDeps = { provider, firecrawl, logger };

    // Run pipeline async
    runPipeline({ topic, targetIcp: targetIcp || 'B2B decision-makers', companyDomain, deps })
        .then(async (result) => {
            // Persist session
            await store.save(result.session);

            send('complete', {
                sessionId: result.session.id,
                status: result.session.status,
                iterations: result.session.iterationCount,
                draft: result.session.currentDraft || '',
                htmlOutput: result.session.htmlOutput || '',
                critiqueLog: result.session.critiqueLog,
                brandDna: result.session.brandDna || null,
            });
            if (!res.destroyed) res.end();
        })
        .catch((err) => {
            send('error', { message: err instanceof Error ? err.message : 'Unknown error' });
            if (!res.destroyed) res.end();
        });

    // Handle client disconnect — pipeline keeps running in background
    req.on('close', () => {
        // res.destroyed will be true after this, guarding future writes
    });
});

const PORT = process.env.DASHBOARD_PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 MCP Pipeline Dashboard running at http://localhost:${PORT}\n`);
});
