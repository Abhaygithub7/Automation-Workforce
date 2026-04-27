// src/mcp-pipeline/logger.ts

export interface LogEntry {
    timestamp: string;
    traceId: string;
    agentRole: string;
    level: 'info' | 'warn' | 'success' | 'error';
    message: string;
    iteration?: number;
}

export interface LoggerOptions {
    traceId: string;
    write?: (line: string) => void;
}

export interface PipelineLogger {
    info(agent: string, message: string, meta?: { iteration?: number }): void;
    warn(agent: string, message: string, meta?: { iteration?: number }): void;
    success(agent: string, message: string, meta?: { iteration?: number }): void;
    error(agent: string, message: string, meta?: { iteration?: number }): void;
}

const LEVEL_ICONS: Record<string, string> = {
    info: 'ℹ️',
    warn: '⚠️',
    success: '✅',
    error: '❌',
};

function formatEntry(
    traceId: string,
    level: string,
    agent: string,
    message: string,
    meta?: { iteration?: number },
): string {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const icon = LEVEL_ICONS[level];
    const iterPart = meta?.iteration != null ? ` | iter:${meta.iteration}` : '';
    return `---\n## [${now}] ${agent} | trace:${traceId}${iterPart}\n**Status:** ${icon} ${message}\n`;
}

export function createLogger(options: LoggerOptions): PipelineLogger {
    const { traceId, write = (line: string) => console.log(line) } = options;

    const log = (
        level: string,
        agent: string,
        message: string,
        meta?: { iteration?: number },
    ) => {
        write(formatEntry(traceId, level, agent, message, meta));
    };

    return {
        info: (agent, message, meta) => log('info', agent, message, meta),
        warn: (agent, message, meta) => log('warn', agent, message, meta),
        success: (agent, message, meta) => log('success', agent, message, meta),
        error: (agent, message, meta) => log('error', agent, message, meta),
    };
}
