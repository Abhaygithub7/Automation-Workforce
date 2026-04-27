// --- SERP Search Types ---

export interface SearchResult {
  url: string;
  title: string;
  snippet: string;
  domain: string;
  position: number;
}

// --- Firecrawl Types ---

export interface ScrapedPage {
  url: string;
  title: string;
  metaDescription: string;
  markdownContent: string;
  scrapedAt: Date;
}

// --- Structural Analysis Types ---

export interface HeadingInfo {
  level: number;
  text: string;
}

export interface StructuralAnalysis {
  wordCount: number;
  headingStructure: {
    h1: number;
    h2: number;
    h3: number;
    h4: number;
    headings: HeadingInfo[];
  };
  faqPresence: boolean;
  tableCount: number;
  listCount: number;
  schemaHints: string[];
}

// --- Orchestrator Types ---

export interface SerpSource {
  url: string;
  title: string;
  domain: string;
  metaDescription: string;
  wordCount: number;
  scrapedAt: Date;
}

export interface AggregatedAnalysis {
  averageWordCount: number;
  headingPatterns: HeadingInfo[];
  faqPresence: boolean;
  schemaTypesDetected: string[];
  competitors: Array<{
    url: string;
    wordCount: number;
    headingCount: number;
    hasFaq: boolean;
    hasSchema: boolean;
  }>;
}

export interface SerpIntelligenceResult {
  sources: SerpSource[];
  analysis: AggregatedAnalysis;
  llmSynthesis?: import('./llm-synthesis.js').LlmSynthesis;
}
