// src/mcp-pipeline/brand-context.ts — Selective Brand DNA injection per agent role
// Opt 5: Each agent gets ONLY its relevant Brand DNA fields to minimize token usage.
import type { BrandDna } from './session.js';

/**
 * Returns a compressed, role-specific Brand DNA context string for the given agent.
 * Research agents get keywords, writers get voice/positioning, QA gets competitive info.
 */
export function brandContextFor(agentId: string, brandDna: BrandDna): string {
    switch (agentId) {
        case 'tora':
        case 'kera':
        case 'cora':
            // Research agents: brand identity + keyword targets
            const keywords = brandDna.keywordOpportunities
                .slice(0, 5)
                .map(k => k.keyword)
                .join(', ');
            return `Brand: ${brandDna.brandName} (${brandDna.domain})\nKeywords: ${keywords || 'none yet'}`;

        case 'draftr':
        case 'bloco':
        case 'cocr':
            // Writers: voice, positioning, target audience
            const icps = brandDna.icps.slice(0, 5).join(', ');
            return `Voice: ${brandDna.brandVoice}\nPositioning: ${brandDna.positioning}\nICPs: ${icps}`;

        case 'simon':
            // QA: positioning + competitive advantage for PLG check
            const advantages = brandDna.competitiveAdvantage.slice(0, 3).join(', ');
            return `Positioning: ${brandDna.positioning}\nAdvantages: ${advantages}`;

        default:
            return '';
    }
}
