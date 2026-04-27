// tests/mcp-pipeline/logger.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    createLogger,
    type LogEntry,
    type PipelineLogger,
} from '../../src/mcp-pipeline/logger.js';

describe('createLogger', () => {
    let output: string[];
    let logger: PipelineLogger;

    beforeEach(() => {
        output = [];
        logger = createLogger({
            traceId: 'trace-abc-123',
            write: (line: string) => output.push(line),
        });
    });

    it('logs info entries with agent role and trace ID', () => {
        logger.info('TORA', 'Researching topic via BrightData');

        expect(output).toHaveLength(1);
        expect(output[0]).toContain('TORA');
        expect(output[0]).toContain('trace-abc-123');
        expect(output[0]).toContain('Researching topic via BrightData');
    });

    it('logs warn entries for QA failures', () => {
        logger.warn('SIMON', 'QA FAIL — Draft missing PLG angle');

        expect(output).toHaveLength(1);
        expect(output[0]).toContain('SIMON');
        expect(output[0]).toContain('⚠️');
        expect(output[0]).toContain('QA FAIL — Draft missing PLG angle');
    });

    it('logs success entries for QA pass', () => {
        logger.success('SIMON', 'QA PASS — Draft approved');

        expect(output).toHaveLength(1);
        expect(output[0]).toContain('SIMON');
        expect(output[0]).toContain('✅');
        expect(output[0]).toContain('QA PASS — Draft approved');
    });

    it('logs error entries for API failures', () => {
        logger.error('CORA', 'Firecrawl API timeout');

        expect(output).toHaveLength(1);
        expect(output[0]).toContain('CORA');
        expect(output[0]).toContain('❌');
        expect(output[0]).toContain('Firecrawl API timeout');
    });

    it('includes iteration number when provided', () => {
        logger.info('DRAFTR', 'Writing skeleton', { iteration: 2 });

        expect(output[0]).toContain('iter:2');
    });

    it('includes a timestamp in each log entry', () => {
        logger.info('KERA', 'Keyword analysis complete');

        // Should contain an ISO-ish timestamp pattern
        expect(output[0]).toMatch(/\d{4}-\d{2}-\d{2}/);
    });

    it('formats as markdown with horizontal rule separator', () => {
        logger.info('REMA', 'Delegating to TORA');

        expect(output[0]).toContain('---');
        expect(output[0]).toContain('##');
    });

    it('accumulates multiple log entries', () => {
        logger.info('TORA', 'Start');
        logger.info('KERA', 'Start');
        logger.warn('SIMON', 'Issue');
        logger.success('SIMON', 'Done');

        expect(output).toHaveLength(4);
    });
});
