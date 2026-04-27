import { describe, it, expect } from 'vitest';
import {
  buildSynthesisPrompt,
  parseSynthesisResponse,
  synthesizeWithLlm,
} from '../../src/serp/llm-synthesis.js';
import type { StructuralAnalysis } from '../../src/serp/types.js';
import type { KeywordCluster } from '../../src/session/session-context.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import type { FakeLLMProvider } from '../../src/agents/fake-llm-provider.js';

const KEYWORD_CLUSTER: KeywordCluster = {
  primary: 'AI content marketing',
  secondary: ['content automation', 'AI writing tools'],
  intent: 'informational',
};

const SAMPLE_ANALYSIS: StructuralAnalysis = {
  wordCount: 1500,
  headingStructure: {
    h1: 1, h2: 3, h3: 2, h4: 0,
    headings: [
      { level: 1, text: 'AI Content Marketing Guide' },
      { level: 2, text: 'Introduction' },
      { level: 2, text: 'Tools' },
      { level: 3, text: 'WriterBot' },
      { level: 3, text: 'ContentAI' },
      { level: 2, text: 'Conclusion' },
    ],
  },
  faqPresence: false,
  tableCount: 1,
  listCount: 2,
  schemaHints: ['Article'],
};

const VALID_SYNTHESIS_JSON = JSON.stringify({
  topicalThemes: ['AI-powered content creation', 'Marketing automation'],
  recurringSubtopics: ['ROI measurement', 'Tool comparison'],
  entityFrequency: [
    { entity: 'GPT-4', count: 5 },
    { entity: 'content marketing', count: 8 },
  ],
  contentGaps: ['No coverage of video content AI', 'Missing pricing comparisons'],
  geoSignals: {
    entityDensityAvg: 3.2,
    citationPatterns: ['According to [source]', 'Research shows that'],
    definitionPatterns: ['[Term] is defined as', '[Concept] refers to'],
  },
});

describe('buildSynthesisPrompt', () => {
  it('includes keyword cluster in prompt', () => {
    const prompt = buildSynthesisPrompt(
      [SAMPLE_ANALYSIS],
      ['# Some markdown content'],
      KEYWORD_CLUSTER,
    );

    expect(prompt).toContain('AI content marketing');
  });

  it('includes structural analysis summary in prompt', () => {
    const prompt = buildSynthesisPrompt(
      [SAMPLE_ANALYSIS],
      ['# Content'],
      KEYWORD_CLUSTER,
    );

    expect(prompt).toContain('1500');
  });

  it('includes raw markdown in prompt', () => {
    const prompt = buildSynthesisPrompt(
      [SAMPLE_ANALYSIS],
      ['# Unique Heading About Widgets'],
      KEYWORD_CLUSTER,
    );

    expect(prompt).toContain('Unique Heading About Widgets');
  });

  it('includes JSON schema instructions', () => {
    const prompt = buildSynthesisPrompt(
      [SAMPLE_ANALYSIS],
      ['# Content'],
      KEYWORD_CLUSTER,
    );

    expect(prompt).toContain('topicalThemes');
    expect(prompt).toContain('geoSignals');
    expect(prompt).toContain('JSON');
  });
});

describe('parseSynthesisResponse', () => {
  it('parses valid JSON into LlmSynthesis', () => {
    const result = parseSynthesisResponse(VALID_SYNTHESIS_JSON);

    expect(result.topicalThemes).toEqual(['AI-powered content creation', 'Marketing automation']);
    expect(result.entityFrequency).toHaveLength(2);
    expect(result.geoSignals.entityDensityAvg).toBe(3.2);
  });

  it('returns empty synthesis for invalid JSON', () => {
    const result = parseSynthesisResponse('not valid json at all');

    expect(result.topicalThemes).toEqual([]);
    expect(result.contentGaps).toEqual([]);
    expect(result.geoSignals.entityDensityAvg).toBe(0);
  });

  it('returns empty synthesis for partial JSON missing required fields', () => {
    const result = parseSynthesisResponse(JSON.stringify({ topicalThemes: ['theme1'] }));

    expect(result.topicalThemes).toEqual(['theme1']);
    expect(result.contentGaps).toEqual([]);
    expect(result.geoSignals.entityDensityAvg).toBe(0);
  });

  it('extracts JSON from markdown code block', () => {
    const wrapped = '```json\n' + VALID_SYNTHESIS_JSON + '\n```';

    const result = parseSynthesisResponse(wrapped);

    expect(result.topicalThemes).toHaveLength(2);
  });
});

describe('synthesizeWithLlm', () => {
  it('invokes LLM and returns parsed synthesis', async () => {
    const llmProvider = createFakeLLMProvider({ defaultResponse: VALID_SYNTHESIS_JSON });

    const result = await synthesizeWithLlm({
      structuralAnalyses: [SAMPLE_ANALYSIS],
      rawMarkdowns: ['# Some content about AI tools'],
      keywordCluster: KEYWORD_CLUSTER,
      llmProvider,
    });

    expect(result.topicalThemes).toHaveLength(2);
    expect(result.geoSignals.citationPatterns.length).toBeGreaterThan(0);
  });

  it('returns empty synthesis when LLM returns garbage', async () => {
    const llmProvider = createFakeLLMProvider({ defaultResponse: 'I cannot produce JSON right now, sorry.' });

    const result = await synthesizeWithLlm({
      structuralAnalyses: [SAMPLE_ANALYSIS],
      rawMarkdowns: ['# Content'],
      keywordCluster: KEYWORD_CLUSTER,
      llmProvider,
    });

    expect(result.topicalThemes).toEqual([]);
    expect(result.contentGaps).toEqual([]);
  });
});
