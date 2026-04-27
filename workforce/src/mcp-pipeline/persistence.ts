// src/mcp-pipeline/persistence.ts — Session persistence layer
//
// Provides a SessionStore interface with two implementations:
// 1. createInMemoryStore() — for testing and development
// 2. createPostgresStore() — for production (requires pg connection)

import type { DebateSession, SessionStatus, CritiqueEntry } from './session.js';

// --- Types ---

export interface StoredSession extends DebateSession {
    createdAt: Date;
    updatedAt: Date;
}

export interface StatusCounts {
    researching: number;
    creating: number;
    reviewing: number;
    structuring: number;
    approved: number;
    failed: number;
}

export interface SessionStore {
    save(session: DebateSession): Promise<void>;
    getById(id: string): Promise<StoredSession | undefined>;
    listAll(): Promise<StoredSession[]>;
    listByStatus(status: SessionStatus): Promise<StoredSession[]>;
    countByStatus(): Promise<StatusCounts>;
}

// =============================================================================
// IN-MEMORY STORE (for testing)
// =============================================================================

export function createInMemoryStore(): SessionStore {
    const sessions = new Map<string, StoredSession>();

    return {
        async save(session: DebateSession): Promise<void> {
            const existing = sessions.get(session.id);
            const now = new Date();
            const stored: StoredSession = {
                ...session,
                createdAt: existing?.createdAt ?? now,
                updatedAt: now,
            };
            sessions.set(session.id, stored);
        },

        async getById(id: string): Promise<StoredSession | undefined> {
            return sessions.get(id);
        },

        async listAll(): Promise<StoredSession[]> {
            return Array.from(sessions.values())
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        },

        async listByStatus(status: SessionStatus): Promise<StoredSession[]> {
            return Array.from(sessions.values())
                .filter(s => s.status === status)
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        },

        async countByStatus(): Promise<StatusCounts> {
            const counts: StatusCounts = {
                researching: 0,
                creating: 0,
                reviewing: 0,
                structuring: 0,
                approved: 0,
                failed: 0,
            };
            for (const session of sessions.values()) {
                if (session.status in counts) {
                    counts[session.status as keyof StatusCounts]++;
                }
            }
            return counts;
        },
    };
}

// =============================================================================
// POSTGRESQL STORE (for production)
// =============================================================================

export interface PostgresConfig {
    connectionString: string;
}

/**
 * Creates a PostgreSQL-backed session store.
 * Requires the `pg` package.
 * 
 * Schema (run once):
 * ```sql
 * CREATE TABLE IF NOT EXISTS pipeline_sessions (
 *     id UUID PRIMARY KEY,
 *     topic TEXT NOT NULL,
 *     target_icp TEXT NOT NULL,
 *     status TEXT NOT NULL DEFAULT 'researching',
 *     current_draft TEXT,
 *     html_output TEXT,
 *     research_package JSONB,
 *     critique_log JSONB DEFAULT '[]',
 *     iteration_count INTEGER DEFAULT 0,
 *     created_at TIMESTAMPTZ DEFAULT NOW(),
 *     updated_at TIMESTAMPTZ DEFAULT NOW()
 * );
 * ```
 */
export function createPostgresStore(config: PostgresConfig): SessionStore {
    // Lazy-import pg to avoid requiring it when using in-memory store
    let pool: any;

    async function getPool() {
        if (!pool) {
            const { default: pg } = await import('pg');
            pool = new pg.Pool({ connectionString: config.connectionString });

            // Ensure table exists
            await pool.query(`
                CREATE TABLE IF NOT EXISTS pipeline_sessions (
                    id UUID PRIMARY KEY,
                    topic TEXT NOT NULL,
                    target_icp TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'researching',
                    current_draft TEXT,
                    html_output TEXT,
                    research_package JSONB,
                    critique_log JSONB DEFAULT '[]',
                    iteration_count INTEGER DEFAULT 0,
                    created_at TIMESTAMPTZ DEFAULT NOW(),
                    updated_at TIMESTAMPTZ DEFAULT NOW()
                )
            `);
        }
        return pool;
    }

    function rowToStoredSession(row: any): StoredSession {
        return {
            id: row.id,
            topic: row.topic,
            targetIcp: row.target_icp,
            status: row.status,
            currentDraft: row.current_draft ?? undefined,
            htmlOutput: row.html_output ?? undefined,
            researchPackage: row.research_package ?? undefined,
            critiqueLog: row.critique_log ?? [],
            iterationCount: row.iteration_count,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at),
        };
    }

    return {
        async save(session: DebateSession): Promise<void> {
            const p = await getPool();
            await p.query(
                `INSERT INTO pipeline_sessions (id, topic, target_icp, status, current_draft, html_output, research_package, critique_log, iteration_count, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
                 ON CONFLICT (id) DO UPDATE SET
                     status = EXCLUDED.status,
                     current_draft = EXCLUDED.current_draft,
                     html_output = EXCLUDED.html_output,
                     research_package = EXCLUDED.research_package,
                     critique_log = EXCLUDED.critique_log,
                     iteration_count = EXCLUDED.iteration_count,
                     updated_at = NOW()`,
                [
                    session.id,
                    session.topic,
                    session.targetIcp,
                    session.status,
                    session.currentDraft ?? null,
                    session.htmlOutput ?? null,
                    session.researchPackage ? JSON.stringify(session.researchPackage) : null,
                    JSON.stringify(session.critiqueLog),
                    session.iterationCount,
                ],
            );
        },

        async getById(id: string): Promise<StoredSession | undefined> {
            const p = await getPool();
            const result = await p.query('SELECT * FROM pipeline_sessions WHERE id = $1', [id]);
            return result.rows.length > 0 ? rowToStoredSession(result.rows[0]) : undefined;
        },

        async listAll(): Promise<StoredSession[]> {
            const p = await getPool();
            const result = await p.query('SELECT * FROM pipeline_sessions ORDER BY created_at DESC');
            return result.rows.map(rowToStoredSession);
        },

        async listByStatus(status: SessionStatus): Promise<StoredSession[]> {
            const p = await getPool();
            const result = await p.query(
                'SELECT * FROM pipeline_sessions WHERE status = $1 ORDER BY created_at DESC',
                [status],
            );
            return result.rows.map(rowToStoredSession);
        },

        async countByStatus(): Promise<StatusCounts> {
            const p = await getPool();
            const result = await p.query(
                'SELECT status, COUNT(*)::int as count FROM pipeline_sessions GROUP BY status',
            );
            const counts: StatusCounts = {
                researching: 0, creating: 0, reviewing: 0,
                structuring: 0, approved: 0, failed: 0,
            };
            for (const row of result.rows) {
                if (row.status in counts) {
                    counts[row.status as keyof StatusCounts] = row.count;
                }
            }
            return counts;
        },
    };
}
