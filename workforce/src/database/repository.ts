import { randomUUID } from 'crypto';

// --- Record Types ---

export interface ClientRecord {
  id: string;
  name: string;
  domain: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogSessionRecord {
  id: string;
  clientId: string;
  status: 'running' | 'completed' | 'failed';
  executionMode: 'new' | 'refresh';
  keywordCluster?: string;
  targetIcp?: string;
  blogObjectiveMarkdown?: string;
  readabilityTarget?: string;
  icpStyleBrief?: string;
  differentiationAngle?: string;
  finalMarkdown?: string;
  finalJson?: Record<string, unknown>;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PhaseRecord {
  id: string;
  sessionId: string;
  phaseName: string;
  phaseOrder: number;
  workspaceStateMarkdown: string;
  createdAt: Date;
}

export interface AgentLogRecord {
  id: string;
  sessionId: string;
  agentName: string;
  teamName: string;
  phaseName: string;
  inputSummary?: string;
  outputMarkdown?: string;
  tokenUsagePrompt?: number;
  tokenUsageCompletion?: number;
  executionTimeMs?: number;
  status: 'success' | 'failure';
  createdAt: Date;
}

// --- SERP Record Types ---

export interface SerpSourceRecord {
  id: string;
  primaryKeyword: string;
  url: string;
  title: string;
  domain: string;
  metaDescription: string;
  markdownContent: string;
  wordCount: number;
  scrapedAt: Date;
}

export interface SerpAnalysisRecord {
  id: string;
  keywordClusterHash: string;
  primaryKeyword: string;
  averageWordCount: number;
  headingPatterns: unknown;
  faqPresence: boolean;
  schemaTypesDetected: string[];
  competitors: unknown;
  llmSynthesis?: unknown;
  createdAt: Date;
}

// --- Content Record Types ---

export interface PublishedBlogRecord {
  id: string;
  clientId: string;
  url?: string;
  primaryKeyword?: string;
  intent?: string;
  summary?: string;
  performanceScore?: number;
  internalLinksUsed?: string[];
  status: 'active' | 'refreshing' | 'retired' | 'redirected';
  createdAt: Date;
}

export interface BlogImageRecord {
  id: string;
  sessionId: string;
  imageType: 'banner' | 'in_article';
  visualType: 'pain' | 'contrast' | 'process' | 'framework' | 'comparison' | 'concept';
  placementHeading?: string;
  promptUsed?: string;
  negativePrompt?: string;
  altText?: string;
  caption?: string;
  title?: string;
  imageUrl?: string;
  width?: number;
  height?: number;
  compliancePassed: boolean;
  createdAt: Date;
}

// --- Keyword Pipeline Record Types ---

export interface KeywordQueueRecord {
  id: string;
  clientId: string;
  keywordCluster: string;
  priority: 'high' | 'medium' | 'low';
  targetIcp?: string;
  notes?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  assignedSessionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GscKeywordInsightRecord {
  id: string;
  clientId: string;
  keyword: string;
  pageUrl?: string;
  impressions: number;
  clicks: number;
  ctr: number;
  avgPosition: number;
  dateRangeStart?: Date;
  dateRangeEnd?: Date;
  syncedAt: Date;
}

// --- Lifecycle + Knowledge Record Types ---

export interface PerformanceSnapshotRecord {
  id: string;
  clientId: string;
  blogUrl: string;
  primaryKeyword?: string;
  impressions: number;
  clicks: number;
  ctr: number;
  avgPosition: number;
  snapshotDate: Date;
  createdAt: Date;
}

export interface ContentRefreshQueueRecord {
  id: string;
  clientId: string;
  blogUrl: string;
  publishedBlogId?: string;
  triggerType: string;
  triggerSeverity: 'hard' | 'soft';
  triggerDetails?: string;
  recommendedAction: 'refresh' | 'retire' | 'consolidate';
  status: 'pending' | 'in_progress' | 'completed' | 'dismissed';
  assignedSessionId?: string;
  flaggedAt: Date;
  resolvedAt?: Date;
}

export interface KnowledgeEmbeddingRecord {
  id: string;
  clientId?: string;
  documentType: string;
  sourceFile?: string;
  sectionHeading?: string;
  chunkText: string;
  embedding: number[];
  lastUpdated?: Date;
  createdAt: Date;
}

export interface TokenUsageSummary {
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
}

// --- Repository Interface ---

export interface DatabaseRepository {
  // Clients
  createClient(input: { name: string; domain: string }): Promise<ClientRecord>;
  getClient(id: string): Promise<ClientRecord | null>;
  getClientByDomain(domain: string): Promise<ClientRecord | null>;

  // Blog Sessions
  createBlogSession(input: { clientId: string; executionMode: 'new' | 'refresh' }): Promise<BlogSessionRecord>;
  getBlogSession(id: string): Promise<BlogSessionRecord | null>;
  updateBlogSession(id: string, updates: Partial<Omit<BlogSessionRecord, 'id' | 'clientId' | 'createdAt'>>): Promise<BlogSessionRecord>;
  listBlogSessions(clientId: string): Promise<BlogSessionRecord[]>;

  // Phase Records
  savePhase(input: { sessionId: string; phaseName: string; phaseOrder: number; workspaceStateMarkdown: string }): Promise<PhaseRecord>;
  getPhases(sessionId: string): Promise<PhaseRecord[]>;

  // Agent Logs
  saveAgentLog(input: {
    sessionId: string;
    agentName: string;
    teamName: string;
    phaseName: string;
    inputSummary?: string;
    outputMarkdown?: string;
    tokenUsagePrompt?: number;
    tokenUsageCompletion?: number;
    executionTimeMs?: number;
    status: 'success' | 'failure';
  }): Promise<AgentLogRecord>;
  getAgentLogs(sessionId: string): Promise<AgentLogRecord[]>;
  getAgentLogsByPhase(sessionId: string, phaseName: string): Promise<AgentLogRecord[]>;
  getSessionTokenUsage(sessionId: string): Promise<TokenUsageSummary>;

  // SERP Sources
  saveSerpSources(primaryKeyword: string, sources: SerpSourceRecord[]): Promise<void>;
  getSerpSources(primaryKeyword: string): Promise<SerpSourceRecord[]>;

  // SERP Analysis
  saveSerpAnalysis(analysis: SerpAnalysisRecord): Promise<void>;
  getSerpAnalysis(keywordClusterHash: string): Promise<SerpAnalysisRecord | null>;

  // Performance Snapshots
  savePerformanceSnapshot(input: Omit<PerformanceSnapshotRecord, 'id' | 'createdAt'>): Promise<PerformanceSnapshotRecord>;
  listPerformanceSnapshots(clientId: string, blogUrl?: string): Promise<PerformanceSnapshotRecord[]>;

  // Content Refresh Queue
  saveRefreshEntry(input: Omit<ContentRefreshQueueRecord, 'id' | 'flaggedAt' | 'resolvedAt'>): Promise<ContentRefreshQueueRecord>;
  listRefreshQueue(clientId: string, status?: string): Promise<ContentRefreshQueueRecord[]>;
  updateRefreshEntry(id: string, updates: Partial<Pick<ContentRefreshQueueRecord, 'status' | 'assignedSessionId'>>): Promise<ContentRefreshQueueRecord>;

  // Knowledge Embeddings
  saveKnowledgeEmbedding(input: Omit<KnowledgeEmbeddingRecord, 'id' | 'createdAt'>): Promise<KnowledgeEmbeddingRecord>;
  listKnowledgeEmbeddings(clientId?: string, documentType?: string): Promise<KnowledgeEmbeddingRecord[]>;

  // Keyword Queue
  saveKeywordEntry(input: Omit<KeywordQueueRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<KeywordQueueRecord>;
  listKeywordQueue(clientId: string, status?: string): Promise<KeywordQueueRecord[]>;
  updateKeywordEntry(id: string, updates: Partial<Pick<KeywordQueueRecord, 'status' | 'assignedSessionId'>>): Promise<KeywordQueueRecord>;

  // GSC Keyword Insights
  saveGscInsight(input: Omit<GscKeywordInsightRecord, 'id' | 'syncedAt'>): Promise<GscKeywordInsightRecord>;
  listGscInsights(clientId: string, keyword?: string): Promise<GscKeywordInsightRecord[]>;

  // Published Blogs
  savePublishedBlog(input: Omit<PublishedBlogRecord, 'id' | 'createdAt'>): Promise<PublishedBlogRecord>;
  getPublishedBlog(id: string): Promise<PublishedBlogRecord | null>;
  listPublishedBlogs(clientId: string, status?: string): Promise<PublishedBlogRecord[]>;

  // Blog Images
  saveBlogImage(input: Omit<BlogImageRecord, 'id' | 'createdAt'>): Promise<BlogImageRecord>;
  getBlogImages(sessionId: string): Promise<BlogImageRecord[]>;
}

// --- In-Memory Implementation ---

export function createInMemoryRepository(): DatabaseRepository {
  const clients = new Map<string, ClientRecord>();
  const sessions = new Map<string, BlogSessionRecord>();
  const phases = new Map<string, PhaseRecord>();
  const agentLogs = new Map<string, AgentLogRecord>();
  const serpSources = new Map<string, SerpSourceRecord[]>();
  const serpAnalyses = new Map<string, SerpAnalysisRecord>();
  const perfSnapshots = new Map<string, PerformanceSnapshotRecord>();
  const refreshQueue = new Map<string, ContentRefreshQueueRecord>();
  const knowledgeEmbeddings = new Map<string, KnowledgeEmbeddingRecord>();
  const keywordQueue = new Map<string, KeywordQueueRecord>();
  const gscInsights = new Map<string, GscKeywordInsightRecord>();
  const publishedBlogs = new Map<string, PublishedBlogRecord>();
  const blogImages = new Map<string, BlogImageRecord>();

  return {
    // Clients
    async createClient(input) {
      for (const c of clients.values()) {
        if (c.domain === input.domain) {
          throw new Error(`Duplicate domain: ${input.domain}`);
        }
      }
      const now = new Date();
      const record: ClientRecord = {
        id: randomUUID(),
        name: input.name,
        domain: input.domain,
        createdAt: now,
        updatedAt: now,
      };
      clients.set(record.id, record);
      return record;
    },

    async getClient(id) {
      return clients.get(id) ?? null;
    },

    async getClientByDomain(domain) {
      for (const c of clients.values()) {
        if (c.domain === domain) return c;
      }
      return null;
    },

    // Blog Sessions
    async createBlogSession(input) {
      const now = new Date();
      const record: BlogSessionRecord = {
        id: randomUUID(),
        clientId: input.clientId,
        status: 'running',
        executionMode: input.executionMode,
        retryCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      sessions.set(record.id, record);
      return record;
    },

    async getBlogSession(id) {
      return sessions.get(id) ?? null;
    },

    async updateBlogSession(id, updates) {
      const existing = sessions.get(id);
      if (!existing) throw new Error(`Session not found: ${id}`);
      const updated: BlogSessionRecord = {
        ...existing,
        ...updates,
        updatedAt: new Date(),
      };
      sessions.set(id, updated);
      return updated;
    },

    async listBlogSessions(clientId) {
      return Array.from(sessions.values()).filter((s) => s.clientId === clientId);
    },

    // Phase Records
    async savePhase(input) {
      const record: PhaseRecord = {
        id: randomUUID(),
        sessionId: input.sessionId,
        phaseName: input.phaseName,
        phaseOrder: input.phaseOrder,
        workspaceStateMarkdown: input.workspaceStateMarkdown,
        createdAt: new Date(),
      };
      phases.set(record.id, record);
      return record;
    },

    async getPhases(sessionId) {
      return Array.from(phases.values())
        .filter((p) => p.sessionId === sessionId)
        .sort((a, b) => a.phaseOrder - b.phaseOrder);
    },

    // Agent Logs
    async saveAgentLog(input) {
      const record: AgentLogRecord = {
        id: randomUUID(),
        sessionId: input.sessionId,
        agentName: input.agentName,
        teamName: input.teamName,
        phaseName: input.phaseName,
        inputSummary: input.inputSummary,
        outputMarkdown: input.outputMarkdown,
        tokenUsagePrompt: input.tokenUsagePrompt,
        tokenUsageCompletion: input.tokenUsageCompletion,
        executionTimeMs: input.executionTimeMs,
        status: input.status,
        createdAt: new Date(),
      };
      agentLogs.set(record.id, record);
      return record;
    },

    async getAgentLogs(sessionId) {
      return Array.from(agentLogs.values()).filter((l) => l.sessionId === sessionId);
    },

    async getAgentLogsByPhase(sessionId, phaseName) {
      return Array.from(agentLogs.values()).filter(
        (l) => l.sessionId === sessionId && l.phaseName === phaseName,
      );
    },

    async getSessionTokenUsage(sessionId) {
      const logs = Array.from(agentLogs.values()).filter((l) => l.sessionId === sessionId);
      const totalPromptTokens = logs.reduce((sum, l) => sum + (l.tokenUsagePrompt ?? 0), 0);
      const totalCompletionTokens = logs.reduce((sum, l) => sum + (l.tokenUsageCompletion ?? 0), 0);
      return {
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens: totalPromptTokens + totalCompletionTokens,
      };
    },

    // SERP Sources
    async saveSerpSources(primaryKeyword, sources) {
      serpSources.set(primaryKeyword, sources);
    },

    async getSerpSources(primaryKeyword) {
      return serpSources.get(primaryKeyword) ?? [];
    },

    // SERP Analysis
    async saveSerpAnalysis(analysis) {
      serpAnalyses.set(analysis.keywordClusterHash, analysis);
    },

    async getSerpAnalysis(keywordClusterHash) {
      return serpAnalyses.get(keywordClusterHash) ?? null;
    },

    // Performance Snapshots
    async savePerformanceSnapshot(input) {
      const record: PerformanceSnapshotRecord = {
        ...input,
        id: randomUUID(),
        createdAt: new Date(),
      };
      perfSnapshots.set(record.id, record);
      return record;
    },

    async listPerformanceSnapshots(clientId, blogUrl?) {
      let results = Array.from(perfSnapshots.values()).filter((s) => s.clientId === clientId);
      if (blogUrl) {
        results = results.filter((s) => s.blogUrl === blogUrl);
      }
      return results;
    },

    // Content Refresh Queue
    async saveRefreshEntry(input) {
      const record: ContentRefreshQueueRecord = {
        ...input,
        id: randomUUID(),
        flaggedAt: new Date(),
      };
      refreshQueue.set(record.id, record);
      return record;
    },

    async listRefreshQueue(clientId, status?) {
      let results = Array.from(refreshQueue.values()).filter((r) => r.clientId === clientId);
      if (status) {
        results = results.filter((r) => r.status === status);
      }
      return results;
    },

    async updateRefreshEntry(id, updates) {
      const existing = refreshQueue.get(id);
      if (!existing) throw new Error(`Refresh entry not found: ${id}`);
      const updated: ContentRefreshQueueRecord = {
        ...existing,
        ...updates,
      };
      refreshQueue.set(id, updated);
      return updated;
    },

    // Knowledge Embeddings
    async saveKnowledgeEmbedding(input) {
      const record: KnowledgeEmbeddingRecord = {
        ...input,
        id: randomUUID(),
        createdAt: new Date(),
      };
      knowledgeEmbeddings.set(record.id, record);
      return record;
    },

    async listKnowledgeEmbeddings(clientId?, documentType?) {
      let results = Array.from(knowledgeEmbeddings.values()).filter((e) =>
        clientId === undefined ? e.clientId === undefined : e.clientId === clientId,
      );
      if (documentType) {
        results = results.filter((e) => e.documentType === documentType);
      }
      return results;
    },

    // Keyword Queue
    async saveKeywordEntry(input) {
      for (const entry of keywordQueue.values()) {
        if (entry.clientId === input.clientId && entry.keywordCluster === input.keywordCluster) {
          throw new Error(`Duplicate keyword: ${input.keywordCluster} for client ${input.clientId}`);
        }
      }
      const now = new Date();
      const record: KeywordQueueRecord = {
        ...input,
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      keywordQueue.set(record.id, record);
      return record;
    },

    async listKeywordQueue(clientId, status?) {
      let results = Array.from(keywordQueue.values()).filter((k) => k.clientId === clientId);
      if (status) {
        results = results.filter((k) => k.status === status);
      }
      return results;
    },

    async updateKeywordEntry(id, updates) {
      const existing = keywordQueue.get(id);
      if (!existing) throw new Error(`Keyword entry not found: ${id}`);
      const updated: KeywordQueueRecord = {
        ...existing,
        ...updates,
        updatedAt: new Date(),
      };
      keywordQueue.set(id, updated);
      return updated;
    },

    // GSC Keyword Insights
    async saveGscInsight(input) {
      const record: GscKeywordInsightRecord = {
        ...input,
        id: randomUUID(),
        syncedAt: new Date(),
      };
      gscInsights.set(record.id, record);
      return record;
    },

    async listGscInsights(clientId, keyword?) {
      let results = Array.from(gscInsights.values()).filter((g) => g.clientId === clientId);
      if (keyword) {
        results = results.filter((g) => g.keyword === keyword);
      }
      return results;
    },

    // Published Blogs
    async savePublishedBlog(input) {
      const record: PublishedBlogRecord = {
        ...input,
        id: randomUUID(),
        createdAt: new Date(),
      };
      publishedBlogs.set(record.id, record);
      return record;
    },

    async getPublishedBlog(id) {
      return publishedBlogs.get(id) ?? null;
    },

    async listPublishedBlogs(clientId, status?) {
      let results = Array.from(publishedBlogs.values()).filter((b) => b.clientId === clientId);
      if (status) {
        results = results.filter((b) => b.status === status);
      }
      return results;
    },

    // Blog Images
    async saveBlogImage(input) {
      // Enforce unique(session_id, image_type)
      for (const img of blogImages.values()) {
        if (img.sessionId === input.sessionId && img.imageType === input.imageType) {
          throw new Error(`Duplicate image: session ${input.sessionId} already has ${input.imageType}`);
        }
      }
      const record: BlogImageRecord = {
        ...input,
        id: randomUUID(),
        createdAt: new Date(),
      };
      blogImages.set(record.id, record);
      return record;
    },

    async getBlogImages(sessionId) {
      return Array.from(blogImages.values()).filter((i) => i.sessionId === sessionId);
    },
  };
}
