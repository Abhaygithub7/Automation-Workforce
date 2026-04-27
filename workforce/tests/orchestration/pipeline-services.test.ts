// tests/orchestration/pipeline-services.test.ts
import { describe, it, expect } from 'vitest';
import type { PipelineServices } from '../../src/orchestration/pipeline-services.js';
import { validateRequiredServices } from '../../src/orchestration/pipeline-services.js';

describe('PipelineServices', () => {
  it('passes validation when no services are required', () => {
    const services: PipelineServices = {};
    expect(() => validateRequiredServices(services, [])).not.toThrow();
  });

  it('passes validation when required services are present', () => {
    const services: PipelineServices = {
      knowledgeStore: {} as any,
      embeddingService: {} as any,
    };
    expect(() => validateRequiredServices(services, ['knowledgeStore', 'embeddingService'])).not.toThrow();
  });

  it('throws when a required service is missing', () => {
    const services: PipelineServices = {};
    expect(() => validateRequiredServices(services, ['knowledgeStore'])).toThrow(
      'Missing required service: knowledgeStore'
    );
  });

  it('reports the first missing service in error message', () => {
    const services: PipelineServices = { knowledgeStore: {} as any };
    expect(() => validateRequiredServices(services, ['knowledgeStore', 'serpSearchClient'])).toThrow(
      'Missing required service: serpSearchClient'
    );
  });
});
