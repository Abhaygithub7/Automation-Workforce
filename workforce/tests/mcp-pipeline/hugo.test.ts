// tests/mcp-pipeline/hugo.test.ts
import { describe, it, expect } from 'vitest';
import {
    markdownToHtml,
    generateSeoMeta,
    buildHtmlPage,
    type SeoMeta,
    type HtmlOutput,
} from '../../src/mcp-pipeline/hugo.js';

describe('markdownToHtml', () => {
    it('converts Markdown headings to HTML', () => {
        const md = '# Title\n\nSome text\n\n## Section\n\nMore text';
        const html = markdownToHtml(md);
        expect(html).toContain('<h1>Title</h1>');
        expect(html).toContain('<h2>Section</h2>');
        expect(html).toContain('<p>Some text</p>');
    });

    it('converts bold and italic', () => {
        const md = 'This is **bold** and *italic* text.';
        const html = markdownToHtml(md);
        expect(html).toContain('<strong>bold</strong>');
        expect(html).toContain('<em>italic</em>');
    });

    it('converts lists', () => {
        const md = '- Item one\n- Item two\n- Item three';
        const html = markdownToHtml(md);
        expect(html).toContain('<ul>');
        expect(html).toContain('<li>Item one</li>');
    });

    it('converts links', () => {
        const md = 'Visit [Example](https://example.com) for more.';
        const html = markdownToHtml(md);
        expect(html).toContain('<a href="https://example.com"');
        expect(html).toContain('Example</a>');
    });

    it('returns empty string for empty input', () => {
        expect(markdownToHtml('')).toBe('');
    });
});

describe('generateSeoMeta', () => {
    it('generates meta title from first heading', () => {
        const meta = generateSeoMeta('# AI Video Commerce\n\nContent here', 'CMOs');
        expect(meta.title).toContain('AI Video Commerce');
    });

    it('generates meta description from first paragraph', () => {
        const meta = generateSeoMeta('# Title\n\nThis is the opening paragraph about AI trends.', 'CMOs');
        expect(meta.description).toBeTruthy();
        expect(meta.description.length).toBeLessThanOrEqual(160);
    });

    it('generates canonical slug from title', () => {
        const meta = generateSeoMeta('# AI Video Commerce Trends 2026\n\nContent', 'CMOs');
        expect(meta.slug).toBe('ai-video-commerce-trends-2026');
    });

    it('includes target ICP in keywords', () => {
        const meta = generateSeoMeta('# Title\n\nContent', 'CMOs');
        expect(meta.keywords).toContain('CMOs');
    });

    it('adds Open Graph tags', () => {
        const meta = generateSeoMeta('# Title\n\nContent about topic.', 'CMOs');
        expect(meta.ogTitle).toBeDefined();
        expect(meta.ogDescription).toBeDefined();
    });
});

describe('buildHtmlPage', () => {
    it('produces a complete HTML document', () => {
        const html = markdownToHtml('# Test\n\nContent');
        const meta: SeoMeta = {
            title: 'Test Title',
            description: 'Test description for SEO.',
            slug: 'test-title',
            keywords: ['test', 'SEO'],
            ogTitle: 'Test Title',
            ogDescription: 'Test description for SEO.',
        };
        const output = buildHtmlPage(html, meta);
        expect(output.html).toContain('<!DOCTYPE html>');
        expect(output.html).toContain('<title>Test Title</title>');
        expect(output.html).toContain('name="description"');
        expect(output.html).toContain('og:title');
        expect(output.html).toContain('<h1>Test</h1>');
    });

    it('includes structured data (JSON-LD) for Article', () => {
        const html = markdownToHtml('# Title\n\nParagraph');
        const meta: SeoMeta = {
            title: 'Title',
            description: 'Desc',
            slug: 'title',
            keywords: ['test'],
            ogTitle: 'Title',
            ogDescription: 'Desc',
        };
        const output = buildHtmlPage(html, meta);
        expect(output.html).toContain('application/ld+json');
        expect(output.html).toContain('"@type":"Article"');
    });

    it('returns the slug and meta alongside HTML', () => {
        const html = markdownToHtml('# Title\n\nContent');
        const meta: SeoMeta = {
            title: 'T', description: 'D', slug: 'slug',
            keywords: [], ogTitle: 'T', ogDescription: 'D',
        };
        const output = buildHtmlPage(html, meta);
        expect(output.slug).toBe('slug');
        expect(output.meta).toBe(meta);
    });
});
