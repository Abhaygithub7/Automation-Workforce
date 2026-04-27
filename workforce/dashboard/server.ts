import express from 'express';
import { randomUUID } from 'crypto';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { generateBlog } from '../src/index.js';
import { createFakeLLMProvider } from '../src/agents/fake-llm-provider.js';
import { createAnthropicProvider } from '../src/agents/anthropic-provider.js';
import { getPhasesForMode } from '../src/session/phases.js';
import type { LLMProvider } from '../src/agents/llm-provider.js';
import type { ExecutionMode } from '../src/session/blog-session.js';
import type { Response } from 'express';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// Active SSE connections per run
const connections = new Map<string, Response>();

// Smart fake provider that returns structured context (same as E2E test)
function makeSmartFakeProvider(): LLMProvider {
  const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
  const originalComplete = provider.complete.bind(provider);

  // Simulate token counts based on tier and prompt size
  function simulateTokens(req: Parameters<typeof provider.complete>[0]) {
    const inputLen = (req.systemPrompt + req.userPrompt).length;
    const inputTokens = Math.round(inputLen / 4); // ~4 chars per token
    const outputTokens = req.tier === 1 ? 800 + Math.floor(Math.random() * 600)
                       : req.tier === 2 ? 400 + Math.floor(Math.random() * 300)
                       :                  150 + Math.floor(Math.random() * 100);
    return { inputTokens, outputTokens };
  }

  async function getStructuredContent(req: Parameters<typeof originalComplete>[0]) {
    if (req.agentId === 'simon') {
      if (req.userPrompt.includes('Keyword Selection')) {
        return JSON.stringify({
          keywordCluster: {
            primary: 'multi-agent blog generation',
            secondary: ['ai content creation', 'blog automation'],
            intent: 'informational',
          },
        });
      }
      if (req.userPrompt.includes('Strategic Roundtable')) {
        return JSON.stringify({
          differentiationAngle: 'proprietary structured debate orchestration',
          readabilityTarget: {
            gradeLevel: { min: 10, max: 14 },
            toneRegister: 'technical',
            sentenceStructure: 'detailed',
            vocabularyTolerance: 'domain-specific',
          },
          icpStyleBrief: {
            icpId: 'icp-1',
            icpName: 'Engineering Leaders',
            awarenessLevel: 'solution-aware',
            writingGuidelines: 'Technical depth with clear structure.',
          },
        });
      }
      if (req.userPrompt.includes('Outline Construction')) {
        return JSON.stringify({
          outline: {
            h1: 'How Multi-Agent AI Generates Better Blog Content',
            sections: [
              { heading: 'The Problem with Single-Model Content', level: 2 },
              { heading: 'How Structured Debate Improves Quality', level: 2 },
              { heading: 'Getting Started with Multi-Agent Blogging', level: 2 },
            ],
            wordTarget: { min: 1000, max: 1500 },
          },
        });
      }
      if (req.userPrompt.includes('SEO & GEO Blueprint')) {
        return JSON.stringify({
          seoBlueprint: {
            metaTitle: 'Multi-Agent Blog Generation: A Technical Guide | Acme',
            metaDescription: 'Learn how structured debate between AI agents produces higher quality blog content.',
            schemaType: 'Article',
            faqRequired: false,
            internalLinks: ['/blog/ai-content-strategy'],
            externalLinks: ['https://research.example.com/multi-agent-systems'],
            geoRequirements: {
              entityDensityTarget: 0.12,
              keyEntities: ['multi-agent blog generation', 'structured debate', 'AI orchestration'],
              quotableStatementTargets: 3,
            },
          },
        });
      }
      if (req.userPrompt.includes('Draft Creation')) {
        return JSON.stringify({
          draft: {
            markdown: [
              '# How Multi-Agent AI Generates Better Blog Content',
              '',
              '## The Problem with Single-Model Content',
              '',
              'Single-model AI content generation lacks the depth and nuance needed for quality multi-agent blog generation. When one model handles everything from keyword research to final drafting, the result is generic content that fails to differentiate.',
              '',
              '## How Structured Debate Improves Quality',
              '',
              'The proprietary structured debate orchestration model ensures each aspect of content creation receives specialized attention. Multiple AI agents propose, synthesize, and critique each other, producing content that stands out.',
              '',
              '## Getting Started with Multi-Agent Blogging',
              '',
              'Getting started with multi-agent blog generation requires understanding the orchestration layer. Each agent has a defined role and tier, from strategic orchestrators to execution specialists.',
            ].join('\n'),
            wordCount: 1200,
          },
        });
      }
    }
    const fallback = await originalComplete(req);
    return fallback.content;
  }

  provider.complete = async (req) => {
    // Add a small delay to make the visualization visible
    await new Promise((r) => setTimeout(r, 300));
    const content = await getStructuredContent(req);
    return { content, tier: req.tier, usage: simulateTokens(req) };
  };

  return provider;
}

function sendSSE(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

// Start a blog generation run
app.post('/api/run', (req, res) => {
  const runId = randomUUID();
  const mode = (req.query.mode as string) ?? 'fake';
  const executionMode = (req.body.executionMode as ExecutionMode) ?? 'new_blog';
  const clientId = (req.body.clientId as string) ?? 'demo-client';

  // Get phases for this execution mode
  const phases = getPhasesForMode(executionMode);

  res.json({ runId, phases: phases.map((p) => ({ phase: p.phase, name: p.name })) });

  // Run generation async — events will be pushed via SSE
  setTimeout(async () => {
    const sseRes = connections.get(runId);
    if (!sseRes) return;

    let provider: LLMProvider;
    if (mode === 'real') {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        sendSSE(sseRes, 'run-failed', { status: 'failed', reason: 'ANTHROPIC_API_KEY not set' });
        return;
      }
      provider = createAnthropicProvider({ apiKey });
    } else {
      provider = makeSmartFakeProvider();
    }

    let phaseIndex = 0;

    try {
      const result = await generateBlog({
        clientId,
        executionMode,
        llmProvider: provider,
        onPhaseComplete: (output) => {
          sendSSE(sseRes, 'phase-complete', {
            phase: phaseIndex,
            name: output.phaseName,
            context: output.session.context,
            agentLogs: output.agentLogs,
            isDebate: !!output.debate,
          });
          phaseIndex++;

          // Send next phase-start if not done
          if (phaseIndex < phases.length) {
            sendSSE(sseRes, 'phase-start', {
              phase: phaseIndex,
              name: phases[phaseIndex].name,
              total: phases.length,
            });
          }
        },
      });

      sendSSE(sseRes, 'run-complete', {
        status: result.session.status,
        context: result.session.context,
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      sendSSE(sseRes, 'run-failed', { status: 'failed', reason });
    }
  }, 100);
});

// SSE event stream
app.get('/api/events/:runId', (req, res) => {
  const { runId } = req.params;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  // Send initial keepalive
  res.write(':ok\n\n');

  connections.set(runId, res);

  req.on('close', () => {
    connections.delete(runId);
  });
});

app.listen(PORT, () => {
  console.log(`\n  Dashboard running at http://localhost:${PORT}\n`);
});
