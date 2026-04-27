import { describe, it, expect } from 'vitest';
import { validateDomain } from '../../src/serp/domain-validator.js';

describe('validateDomain', () => {
  it('returns valid for a proper URL', () => {
    const result = validateDomain('https://example.com');

    expect(result.valid).toBe(true);
    expect(result.domain).toBe('example.com');
    expect(result.url).toBe('https://example.com');
  });

  it('adds https:// when no protocol provided', () => {
    const result = validateDomain('example.com');

    expect(result.valid).toBe(true);
    expect(result.domain).toBe('example.com');
    expect(result.url).toBe('https://example.com');
  });

  it('strips www. from domain', () => {
    const result = validateDomain('https://www.example.com');

    expect(result.valid).toBe(true);
    expect(result.domain).toBe('example.com');
  });

  it('lowercases the domain', () => {
    const result = validateDomain('https://Example.COM');

    expect(result.valid).toBe(true);
    expect(result.domain).toBe('example.com');
  });

  it('strips trailing slashes from URL', () => {
    const result = validateDomain('https://example.com/');

    expect(result.url).toBe('https://example.com');
  });

  it('rejects empty string', () => {
    const result = validateDomain('');

    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('rejects localhost', () => {
    const result = validateDomain('http://localhost');

    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('rejects IP addresses', () => {
    const result = validateDomain('http://192.168.1.1');

    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('rejects strings with no valid TLD', () => {
    const result = validateDomain('not-a-domain');

    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('handles http:// URLs by preserving protocol', () => {
    const result = validateDomain('http://example.com');

    expect(result.valid).toBe(true);
    expect(result.url).toBe('http://example.com');
  });
});
