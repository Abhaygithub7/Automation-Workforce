// src/mcp-pipeline/hugo.ts — HTML/SEO structuring agent module
//
// Converts Markdown drafts into SEO-optimized HTML pages with:
// - Heading hierarchy, lists, bold/italic, links
// - Meta title, description, slug, keywords, Open Graph
// - JSON-LD structured data (Article schema)

// --- Types ---

export interface SeoMeta {
    title: string;
    description: string;
    slug: string;
    keywords: string[];
    ogTitle: string;
    ogDescription: string;
}

export interface HtmlOutput {
    html: string;
    slug: string;
    meta: SeoMeta;
}

// --- Markdown → HTML conversion (lightweight, no deps) ---

export function markdownToHtml(md: string): string {
    if (!md) return '';

    let html = md;

    // Headings (h1-h6)
    html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
    html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
    html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
    html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');

    // Bold and italic (order matters: bold first, then italic)
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

    // Unordered lists
    html = html.replace(/^(?:- (.+)\n?)+/gm, (match) => {
        const items = match.trim().split('\n')
            .map(line => line.replace(/^- /, ''))
            .filter(Boolean)
            .map(item => `<li>${item}</li>`)
            .join('\n');
        return `<ul>\n${items}\n</ul>`;
    });

    // Ordered lists
    html = html.replace(/^(?:\d+\.\s+(.+)\n?)+/gm, (match) => {
        const items = match.trim().split('\n')
            .map(line => line.replace(/^\d+\.\s+/, ''))
            .filter(Boolean)
            .map(item => `<li>${item}</li>`)
            .join('\n');
        return `<ol>\n${items}\n</ol>`;
    });

    // Paragraphs — lines that aren't already wrapped in HTML tags
    html = html.split('\n\n')
        .map(block => {
            const trimmed = block.trim();
            if (!trimmed) return '';
            if (trimmed.startsWith('<')) return trimmed;
            return `<p>${trimmed}</p>`;
        })
        .filter(Boolean)
        .join('\n');

    return html;
}

// --- SEO Metadata generation ---

export function generateSeoMeta(markdown: string, targetIcp: string): SeoMeta {
    const lines = markdown.split('\n').filter(Boolean);

    // Extract title from first H1
    const titleLine = lines.find(l => l.startsWith('# '));
    const title = titleLine ? titleLine.replace(/^#\s+/, '').trim() : 'Untitled';

    // Extract description from first paragraph (non-heading line)
    const descLine = lines.find(l => !l.startsWith('#') && l.trim().length > 0);
    let description = descLine ? descLine.trim() : '';
    if (description.length > 160) {
        description = description.slice(0, 157) + '...';
    }

    // Generate slug
    const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 80);

    // Extract keywords from headings + ICP
    const headingKeywords = lines
        .filter(l => l.startsWith('#'))
        .map(l => l.replace(/^#+\s*/, '').trim())
        .slice(0, 5);

    const keywords = [...new Set([targetIcp, ...headingKeywords])];

    return {
        title,
        description,
        slug,
        keywords,
        ogTitle: title,
        ogDescription: description,
    };
}

// --- Full HTML page builder ---

export function buildHtmlPage(bodyHtml: string, meta: SeoMeta): HtmlOutput {
    const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: meta.title,
        description: meta.description,
        keywords: meta.keywords.join(', '),
    });

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${meta.title}</title>
    <meta name="description" content="${meta.description}">
    <meta name="keywords" content="${meta.keywords.join(', ')}">
    <meta property="og:title" content="${meta.ogTitle}">
    <meta property="og:description" content="${meta.ogDescription}">
    <meta property="og:type" content="article">
    <link rel="canonical" href="/${meta.slug}">
    <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
    <article>
        ${bodyHtml}
    </article>
</body>
</html>`;

    return { html, slug: meta.slug, meta };
}
