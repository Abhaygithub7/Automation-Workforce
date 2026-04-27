import type { ScrapedPage } from './types.js';

export interface FirecrawlClient {
  scrape(url: string): Promise<ScrapedPage>;
}

export function createFakeFirecrawlClient(
  pages: Record<string, ScrapedPage>,
): FirecrawlClient {
  return {
    async scrape(url) {
      const page = pages[url];
      if (!page) {
        throw new Error(`No fake page for URL: ${url}`);
      }
      return page;
    },
  };
}

function extractStringField(value: unknown): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  if (typeof value === 'string') {
    return value;
  }
  return '';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseFirecrawlResponse(response: any, url: string): ScrapedPage {
  const data = response?.data ?? {};
  const metadata = data.metadata ?? {};

  return {
    url,
    title: extractStringField(metadata.title),
    metaDescription: extractStringField(metadata.description),
    markdownContent: data.markdown ?? '',
    scrapedAt: new Date(),
  };
}

export function createFirecrawlClient(_apiKey: string): FirecrawlClient {
  throw new Error('Not implemented');
}
