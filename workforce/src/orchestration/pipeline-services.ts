// src/orchestration/pipeline-services.ts
import type { KnowledgeStore, EmbeddingService } from '../knowledge/knowledge-store.js';
import type { SerpSearchClient } from '../serp/serp-search-client.js';
import type { FirecrawlClient } from '../serp/firecrawl-client.js';
import type { GeminiImageClient } from '../image/gemini-client.js';
import type { UrlStore } from '../url/url-store.js';
import type { WebflowClient } from '../export/webflow-client.js';
import type { WebflowConfig } from '../export/webflow-types.js';
import type { DatabaseRepository } from '../database/repository.js';

export interface PipelineServices {
  knowledgeStore?: KnowledgeStore;
  embeddingService?: EmbeddingService;
  serpSearchClient?: SerpSearchClient;
  firecrawlClient?: FirecrawlClient;
  geminiClient?: GeminiImageClient;
  urlStore?: UrlStore;
  webflowClient?: WebflowClient;
  webflowConfig?: WebflowConfig;
  repository?: DatabaseRepository;
}

export function validateRequiredServices(
  services: PipelineServices,
  required: (keyof PipelineServices)[],
): void {
  for (const key of required) {
    if (!services[key]) {
      throw new Error(`Missing required service: ${key}`);
    }
  }
}
