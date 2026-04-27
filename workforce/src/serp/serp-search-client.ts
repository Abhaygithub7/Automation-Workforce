import type { SearchResult } from './types.js';

export interface SerpSearchClient {
  search(query: string, options?: { excludeDomains?: string[] }): Promise<SearchResult[]>;
}

export function createFakeSerpSearchClient(cannedResults: SearchResult[]): SerpSearchClient {
  return {
    async search(_query, options) {
      const excludeDomains = options?.excludeDomains ?? [];
      return cannedResults.filter(
        (r) => !excludeDomains.includes(r.domain),
      );
    },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseSerpApiResponse(response: any): SearchResult[] {
  const organicResults = response?.organic_results;
  if (!Array.isArray(organicResults)) {
    return [];
  }

  return organicResults.map((item: any) => {
    let domain = '';
    try {
      domain = new URL(item.link).hostname.replace(/^www\./i, '').toLowerCase();
    } catch {
      domain = '';
    }

    return {
      url: item.link ?? '',
      title: item.title ?? '',
      snippet: item.snippet ?? '',
      domain,
      position: item.position ?? 0,
    };
  });
}

export function createSerpSearchClient(_apiKey: string): SerpSearchClient {
  throw new Error('Not implemented');
}
