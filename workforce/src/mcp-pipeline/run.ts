#!/usr/bin/env node
// src/mcp-pipeline/run.ts — CLI entry point for the MCP pipeline
//
// Usage:
//   npx tsx workforce/src/mcp-pipeline/run.ts "AI video commerce"
//   npx tsx workforce/src/mcp-pipeline/run.ts "best CRM for small businesses" --icp "CMOs" --domain vyrill.com
//   npx tsx workforce/src/mcp-pipeline/run.ts "AI marketing" --domain vyrill.com --refresh
//   npx tsx workforce/src/mcp-pipeline/run.ts "AI marketing" --domain vyrill.com --supabase-mcp "https://mcp.supabase.com/mcp?project_ref=xxx"

import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadConfig } from './config.js';
import { createLogger } from './logger.js';
import { createOpenRouterProvider } from './openrouter.js';
import { createRealFirecrawlClient } from './mcp-clients.js';
import { runPipeline } from './simon.js';
import { randomUUID } from 'node:crypto';

// Load .env from project root
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../../.env') });

async function main() {
    // Parse CLI args
    const args = process.argv.slice(2);
    const icpIndex = args.indexOf('--icp');
    const targetIcp = icpIndex >= 0 ? args[icpIndex + 1] : 'B2B decision-makers';
    const domainIndex = args.indexOf('--domain');
    const companyDomain = domainIndex >= 0 ? args[domainIndex + 1] : undefined;
    const refreshBrand = args.includes('--refresh');
    const mcpIndex = args.indexOf('--supabase-mcp');
    const supabaseMcpUrl = mcpIndex >= 0 ? args[mcpIndex + 1] : undefined;
    const topic = args.find(a => !a.startsWith('--') && args.indexOf(a) !== icpIndex + 1 && args.indexOf(a) !== domainIndex + 1 && args.indexOf(a) !== mcpIndex + 1) ?? '';

    if (!topic) {
        console.error('Usage: npx tsx workforce/src/mcp-pipeline/run.ts "<topic>" [--icp "<ICP>"] [--domain <domain>] [--supabase-mcp <url>] [--refresh]');
        process.exit(1);
    }

    // Load config
    const cfg = loadConfig();

    // Create trace ID
    const traceId = randomUUID().slice(0, 8);

    // Create logger (writes to console)
    const logger = createLogger({ traceId });

    console.log('\n' + '='.repeat(60));
    console.log('  MCP Pipeline — Live Run');
    console.log('='.repeat(60));
    console.log(`  Topic:  "${topic}"`);
    console.log(`  ICP:    "${targetIcp}"`);
    console.log(`  Domain: ${companyDomain || '(none — no brand discovery)'}`);
    console.log(`  MCP:    ${supabaseMcpUrl || cfg.supabase.mcpUrl || '(none)'}`);
    console.log(`  Trace:  ${traceId}`);
    console.log(`  Model:  ${cfg.openRouter.models.tier2}`);
    console.log('='.repeat(60) + '\n');

    // Create Firecrawl client (search + scrape)
    const firecrawl = createRealFirecrawlClient({
        apiKey: cfg.firecrawl.apiKey,
    });

    // Create OpenRouter provider
    const provider = createOpenRouterProvider({
        apiKey: cfg.openRouter.apiKey,
        models: cfg.openRouter.models,
    });

    // Run the pipeline
    const startTime = Date.now();

    try {
        const result = await runPipeline({
            topic,
            targetIcp,
            companyDomain,
            refreshBrand,
            supabaseMcpUrl: supabaseMcpUrl || cfg.supabase.mcpUrl || undefined,
            deps: { provider, firecrawl, logger },
        });

        const duration = ((Date.now() - startTime) / 1000).toFixed(1);

        console.log('\n' + '='.repeat(60));
        console.log('  PIPELINE COMPLETE');
        console.log('='.repeat(60));
        console.log(`  Status:     ${result.session.status}`);
        console.log(`  Iterations: ${result.session.iterationCount}`);
        console.log(`  Duration:   ${duration}s`);
        console.log('='.repeat(60));

        // Save output
        if (result.session.currentDraft) {
            const outputDir = resolve(__dirname, '../../../output');
            mkdirSync(outputDir, { recursive: true });

            const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50);
            const date = new Date().toISOString().slice(0, 10);
            const outputPath = resolve(outputDir, `${date}-${slug}.md`);

            writeFileSync(outputPath, result.session.currentDraft, 'utf-8');
            console.log(`\n  📄 Blog draft saved to: ${outputPath}`);
        }

        // Save session log
        if (result.session.critiqueLog.length > 0) {
            console.log('\n  📋 Critique log:');
            for (const entry of result.session.critiqueLog) {
                const icon = entry.passed ? '✅' : '❌';
                console.log(`    ${icon} Iteration ${entry.iteration}: ${entry.reasons.join('; ') || 'PASS'}`);
            }
        }

        console.log('');
    } catch (error) {
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        console.error(`\n❌ Pipeline failed after ${duration}s:`);
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    }
}

main();
