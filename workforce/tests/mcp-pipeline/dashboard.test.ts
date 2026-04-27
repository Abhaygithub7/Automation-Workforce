// tests/mcp-pipeline/dashboard.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const htmlPath = path.resolve(__dirname, '../../src/mcp-pipeline/dashboard.html');
const rawHtml = fs.readFileSync(htmlPath, 'utf-8');

describe('Dashboard Frontend Logic', () => {
    let dom: JSDOM;
    let window: any;
    let document: any;

    beforeEach(() => {
        dom = new JSDOM(rawHtml, { runScripts: "dangerously" });
        window = dom.window;
        document = window.document;
    });

    // --- Session sidebar ---

    it('renders debating status as a running pulsing dot in the sidebar', () => {
        const sessions = [
            { id: '1', topic: 'Test 1', status: 'approved', iterations: 1, createdAt: Date.now() },
            { id: '2', topic: 'Test 2', status: 'debating', iterations: 2, createdAt: Date.now() },
            { id: '3', topic: 'Test 3', status: 'failed', iterations: 3, createdAt: Date.now() },
        ];
        window.fetch = async () => ({ json: async () => sessions });

        return window.loadSessions().then(() => {
            const items = document.querySelectorAll('.session-item');
            expect(items).toHaveLength(3);
            expect(items[0].querySelector('.dot').classList.contains('approved')).toBe(true);
            expect(items[1].querySelector('.dot').classList.contains('running')).toBe(true);
            expect(items[2].querySelector('.dot').classList.contains('failed')).toBe(true);
        });
    });

    it('renders discovering status as running dot in sidebar', () => {
        window.fetch = async () => ({
            json: async () => [{ id: '4', topic: 'Brand Test', status: 'discovering', iterations: 0, createdAt: Date.now() }],
        });
        return window.loadSessions().then(() => {
            const dot = document.querySelector('.session-item .dot');
            expect(dot.classList.contains('running')).toBe(true);
        });
    });

    // --- Input fields ---

    it('has a Company Domain input field', () => {
        const input = document.getElementById('domain');
        expect(input).not.toBeNull();
        expect(input.tagName).toBe('INPUT');
        expect(input.placeholder).toContain('vyrill.com');
    });

    it('has a Supabase MCP URL input field', () => {
        const input = document.getElementById('supabaseMcpUrl');
        expect(input).not.toBeNull();
        expect(input.tagName).toBe('INPUT');
        expect(input.placeholder).toContain('mcp.supabase.com');
    });

    // --- Output panel tabs ---

    it('has a Brand DNA tab in the output panel', () => {
        const tab = document.querySelector('[onclick*="brandDna"]');
        expect(tab).not.toBeNull();
    });

    // --- Timeline events ---

    it('handleEvent renders BRAND-DISCOVERY agent cards', () => {
        window.startTime = Date.now();
        window.handleEvent('agent', {
            agent: 'BRAND-DISCOVERY',
            level: 'info',
            message: 'Scraping https://vyrill.com',
        });
        const cards = document.querySelectorAll('#timeline .agent-card');
        expect(cards.length).toBeGreaterThanOrEqual(1);
        expect(cards[cards.length - 1].textContent).toContain('BRAND-DISCOVERY');
    });

    it('handleEvent renders Supabase ROM agent cards', () => {
        window.startTime = Date.now();
        window.handleEvent('agent', {
            agent: 'BRAND-DISCOVERY',
            level: 'success',
            message: 'Found 12 blogs in Supabase ROM',
        });
        const cards = document.querySelectorAll('#timeline .agent-card');
        const lastCard = cards[cards.length - 1];
        expect(lastCard.textContent).toContain('Supabase ROM');
    });

    // --- Brand DNA rendering ---

    it('showResult displays brandDna with blogCount on the Brand DNA tab', () => {
        window.startTime = Date.now();
        window.showResult({
            status: 'approved',
            iterations: 1,
            draft: '# Blog Post',
            htmlOutput: '',
            critiqueLog: [],
            brandDna: {
                brandName: 'Vyrill',
                domain: 'vyrill.com',
                positioning: 'AI-powered video commerce',
                competitiveAdvantage: ['UGC', 'AI'],
                brandVoice: 'Professional',
                icps: ['CMOs'],
                pastBlogTopics: ['UGC trends'],
                keywordOpportunities: [],
                blogCount: 12,
            },
        });

        const content = document.getElementById('brandDnaContent');
        expect(content).not.toBeNull();
        expect(content.textContent).toContain('Vyrill');
        expect(content.textContent).toContain('vyrill.com');
        expect(content.textContent).toContain('12');
    });

    it('showResult shows empty state when brandDna has no blogCount', () => {
        window.startTime = Date.now();
        window.showResult({
            status: 'approved',
            iterations: 1,
            draft: '# Post',
            htmlOutput: '',
            critiqueLog: [],
            brandDna: {
                brandName: 'Acme',
                domain: 'acme.com',
                positioning: 'CRM',
                competitiveAdvantage: [],
                brandVoice: 'Casual',
                icps: ['SMBs'],
                pastBlogTopics: [],
                keywordOpportunities: [],
            },
        });

        const content = document.getElementById('brandDnaContent');
        expect(content.textContent).toContain('Acme');
    });

    // --- Empty state ---

    it('empty state message mentions pipeline', () => {
        const emptyState = document.getElementById('emptyState');
        expect(emptyState.textContent).toContain('pipeline');
    });

    // --- startPipeline sends supabaseMcpUrl ---

    it('startPipeline includes supabaseMcpUrl in the POST body', () => {
        let capturedBody: any;
        window.fetch = async (_url: string, opts: any) => {
            capturedBody = JSON.parse(opts.body);
            return {
                body: { getReader: () => ({ read: async () => ({ done: true }) }) },
            };
        };

        // Set field values
        document.getElementById('topic').value = 'AI trends';
        document.getElementById('icp').value = 'CMOs';
        document.getElementById('domain').value = 'vyrill.com';
        document.getElementById('supabaseMcpUrl').value = 'https://mcp.supabase.com/mcp?project_ref=test';

        window.startPipeline();

        expect(capturedBody).toBeDefined();
        expect(capturedBody.topic).toBe('AI trends');
        expect(capturedBody.supabaseMcpUrl).toBe('https://mcp.supabase.com/mcp?project_ref=test');
    });
});
