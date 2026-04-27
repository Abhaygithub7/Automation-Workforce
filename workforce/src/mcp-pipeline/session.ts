// src/mcp-pipeline/session.ts
import { randomUUID } from 'node:crypto';

// --- Types ---

export type SessionStatus =
    | 'discovering'
    | 'researching'
    | 'debating'
    | 'creating'
    | 'expanding'
    | 'reviewing'
    | 'structuring'
    | 'approved'
    | 'failed';

export interface KeywordData {
    keyword: string;
    volume: number;
    difficulty: number;
    intent: string;
}

export interface BrandDna {
    brandName: string;
    domain: string;
    positioning: string;
    competitiveAdvantage: string[];
    brandVoice: string;
    icps: string[];
    pastBlogTopics: string[];
    keywordOpportunities: KeywordData[];
    blogCount?: number;
}

export interface ResearchPackage {
    topic: string;
    keywords: string;
    internalLinks: string;
    externalLinks: string;
    competitors: string;
    cannibalizationRisk: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CritiqueEntry {
    iteration: number;
    passed: boolean;
    reasons: string[];
    timestamp: number;
}

export interface DebateSession {
    id: string;
    topic: string;
    targetIcp: string;
    companyDomain?: string;
    brandDna?: BrandDna;
    researchPackage?: ResearchPackage;
    currentDraft?: string;
    htmlOutput?: string;
    critiqueLog: CritiqueEntry[];
    iterationCount: number;
    status: SessionStatus;
}

// --- Factory ---

export interface CreateSessionInput {
    topic: string;
    targetIcp: string;
    companyDomain?: string;
}

export function createDebateSession(input: CreateSessionInput): DebateSession {
    return {
        id: randomUUID(),
        topic: input.topic,
        targetIcp: input.targetIcp,
        companyDomain: input.companyDomain,
        critiqueLog: [],
        iterationCount: 0,
        status: 'discovering',
    };
}

// --- State transitions ---

export function transitionStatus(
    session: DebateSession,
    newStatus: SessionStatus,
): DebateSession {
    return { ...session, status: newStatus };
}

// --- Critique log ---

export interface CritiqueInput {
    passed: boolean;
    reasons: string[];
}

export function appendCritique(
    session: DebateSession,
    critique: CritiqueInput,
): DebateSession {
    const nextIteration = session.iterationCount + 1;
    const entry: CritiqueEntry = {
        iteration: nextIteration,
        passed: critique.passed,
        reasons: critique.reasons,
        timestamp: Date.now(),
    };
    return {
        ...session,
        critiqueLog: [...session.critiqueLog, entry],
        iterationCount: nextIteration,
    };
}
