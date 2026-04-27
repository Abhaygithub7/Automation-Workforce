import type { StructuralAnalysis } from './types.js';
import type { KeywordCluster } from '../session/session-context.js';
import type { LLMProvider } from '../agents/llm-provider.js';

export interface LlmSynthesis {
  topicalThemes: string[];
  recurringSubtopics: string[];
  entityFrequency: Array<{ entity: string; count: number }>;
  contentGaps: string[];
  geoSignals: {
    entityDensityAvg: number;
    citationPatterns: string[];
    definitionPatterns: string[];
  };
}

export function buildSynthesisPrompt(
  structuralAnalyses: StructuralAnalysis[],
  rawMarkdowns: string[],
  keywordCluster: KeywordCluster,
): string {
  const keywordSection = `Target keyword cluster: "${keywordCluster.primary}" (secondary: ${keywordCluster.secondary.join(', ')}, intent: ${keywordCluster.intent})`;

  const analysisSummaries = structuralAnalyses.map((a, i) => {
    const headingList = a.headingStructure.headings.map((h) => `${'#'.repeat(h.level)} ${h.text}`).join('\n');
    return `--- Source ${i + 1} ---\nWord count: ${a.wordCount}\nHeadings:\n${headingList}\nFAQ: ${a.faqPresence}\nTables: ${a.tableCount}\nLists: ${a.listCount}\nSchema hints: ${a.schemaHints.join(', ')}`;
  }).join('\n\n');

  const markdownSections = rawMarkdowns.map((md, i) =>
    `--- Source ${i + 1} Raw Content ---\n${md}`
  ).join('\n\n');

  return `Analyze the following top-ranking content for the keyword cluster and produce a structured JSON synthesis.

${keywordSection}

## Structural Analysis Summary
${analysisSummaries}

## Raw Content
${markdownSections}

## Instructions
Analyze the content above and return a JSON object with this exact structure:
{
  "topicalThemes": ["theme1", "theme2", ...],
  "recurringSubtopics": ["subtopic1", "subtopic2", ...],
  "entityFrequency": [{"entity": "name", "count": number}, ...],
  "contentGaps": ["gap1", "gap2", ...],
  "geoSignals": {
    "entityDensityAvg": number,
    "citationPatterns": ["pattern1", ...],
    "definitionPatterns": ["pattern1", ...]
  }
}

Return ONLY the JSON object, no additional text.`;
}

function emptySynthesis(): LlmSynthesis {
  return {
    topicalThemes: [],
    recurringSubtopics: [],
    entityFrequency: [],
    contentGaps: [],
    geoSignals: {
      entityDensityAvg: 0,
      citationPatterns: [],
      definitionPatterns: [],
    },
  };
}

export function parseSynthesisResponse(llmResponse: string): LlmSynthesis {
  let jsonStr = llmResponse.trim();

  // Extract JSON from markdown code block if wrapped
  const codeBlockMatch = jsonStr.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  try {
    const parsed = JSON.parse(jsonStr);
    const empty = emptySynthesis();

    return {
      topicalThemes: Array.isArray(parsed.topicalThemes) ? parsed.topicalThemes : empty.topicalThemes,
      recurringSubtopics: Array.isArray(parsed.recurringSubtopics) ? parsed.recurringSubtopics : empty.recurringSubtopics,
      entityFrequency: Array.isArray(parsed.entityFrequency) ? parsed.entityFrequency : empty.entityFrequency,
      contentGaps: Array.isArray(parsed.contentGaps) ? parsed.contentGaps : empty.contentGaps,
      geoSignals: {
        entityDensityAvg: typeof parsed.geoSignals?.entityDensityAvg === 'number' ? parsed.geoSignals.entityDensityAvg : 0,
        citationPatterns: Array.isArray(parsed.geoSignals?.citationPatterns) ? parsed.geoSignals.citationPatterns : [],
        definitionPatterns: Array.isArray(parsed.geoSignals?.definitionPatterns) ? parsed.geoSignals.definitionPatterns : [],
      },
    };
  } catch {
    return emptySynthesis();
  }
}

export async function synthesizeWithLlm(input: {
  structuralAnalyses: StructuralAnalysis[];
  rawMarkdowns: string[];
  keywordCluster: KeywordCluster;
  llmProvider: LLMProvider;
}): Promise<LlmSynthesis> {
  const prompt = buildSynthesisPrompt(
    input.structuralAnalyses,
    input.rawMarkdowns,
    input.keywordCluster,
  );

  const response = await input.llmProvider.complete({
    systemPrompt: 'You are a SERP analysis specialist. Analyze competitor content and extract structured insights. Return only valid JSON.',
    userPrompt: prompt,
    agentId: 'serp-optimization-analyst',
    tier: 2,
  });

  return parseSynthesisResponse(response.content);
}
