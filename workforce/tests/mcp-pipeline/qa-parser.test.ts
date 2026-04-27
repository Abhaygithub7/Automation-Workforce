// tests/mcp-pipeline/qa-parser.test.ts
import { describe, it, expect } from 'vitest';
import { parseQaResult } from '../../src/mcp-pipeline/simon.js';

describe('parseQaResult', () => {
    // --- Should detect PASS ---

    it('detects explicit VERDICT: PASS', () => {
        const result = parseQaResult('## QA Review\n**VERDICT: PASS**\nAll criteria met.');
        expect(result.passed).toBe(true);
        expect(result.reasons).toEqual([]);
    });

    it('detects the word PASS in various formats', () => {
        expect(parseQaResult('**Status:** ✅ PASS').passed).toBe(true);
        expect(parseQaResult('PASS — draft approved').passed).toBe(true);
        expect(parseQaResult('Status: PASS').passed).toBe(true);
    });

    it('detects "approved" as a pass signal', () => {
        const result = parseQaResult('The draft is approved for publishing. All requirements met.');
        expect(result.passed).toBe(true);
    });

    it('detects "meets criteria" as a pass signal', () => {
        const result = parseQaResult('This draft meets all the criteria outlined in the QA checklist.');
        expect(result.passed).toBe(true);
    });

    it('detects "ready for publishing" as a pass signal', () => {
        const result = parseQaResult('The content is ready for publishing with no issues.');
        expect(result.passed).toBe(true);
    });

    it('detects "no issues found" as a pass signal', () => {
        const result = parseQaResult('After thorough review, no issues found. Content is well-structured.');
        expect(result.passed).toBe(true);
    });

    // --- Should detect FAIL ---

    it('detects explicit VERDICT: FAIL', () => {
        const result = parseQaResult('**VERDICT: FAIL**\n**Issues:** Missing PLG angle.');
        expect(result.passed).toBe(false);
        expect(result.reasons.length).toBeGreaterThan(0);
    });

    it('detects FAIL keyword', () => {
        const result = parseQaResult('## QA Review\n**Status:** FAIL\n**Issues:** No product mention');
        expect(result.passed).toBe(false);
    });

    it('extracts issue reasons from response', () => {
        const result = parseQaResult('**VERDICT: FAIL**\n**Issues:** Missing PLG angle. No product mention in section 2.');
        expect(result.passed).toBe(false);
        expect(result.reasons).toContain('Missing PLG angle');
    });

    it('defaults to FAIL when response is ambiguous (no clear signals)', () => {
        const result = parseQaResult('The draft needs improvement in several areas and could benefit from more data.');
        expect(result.passed).toBe(false);
        expect(result.reasons.length).toBeGreaterThan(0);
    });

    it('detects FAIL when response mentions needs revision', () => {
        const result = parseQaResult('This draft needs revision. The PLG angle is missing and brand alignment is weak.');
        expect(result.passed).toBe(false);
    });
});
