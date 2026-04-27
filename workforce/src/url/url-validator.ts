import type { UrlValidationResult } from './types.js';
import type { UrlStore } from './url-store.js';

const MARKDOWN_LINK_RE = /\[[^\]]*\]\((https?:\/\/[^)]+)\)/g;
const HREF_RE = /href="(https?:\/\/[^"]+)"/g;
const BARE_URL_RE = /(?<![("=])(https?:\/\/[^\s)<>"]+)/g;

export function extractUrls(text: string): string[] {
  const found = new Set<string>();

  for (const match of text.matchAll(MARKDOWN_LINK_RE)) {
    found.add(match[1]);
  }
  for (const match of text.matchAll(HREF_RE)) {
    found.add(match[1]);
  }
  for (const match of text.matchAll(BARE_URL_RE)) {
    found.add(match[1]);
  }

  return Array.from(found);
}

export interface ValidateUrlsInput {
  text: string;
  clientId: string;
  urlStore: UrlStore;
}

export async function validateUrls(input: ValidateUrlsInput): Promise<UrlValidationResult> {
  const { text, clientId, urlStore } = input;
  const urls = extractUrls(text);

  const approvedUrls: string[] = [];
  const unapprovedUrls: string[] = [];

  for (const url of urls) {
    const approved = await urlStore.isApproved(clientId, url);
    if (approved) {
      approvedUrls.push(url);
    } else {
      unapprovedUrls.push(url);
    }
  }

  return {
    passed: unapprovedUrls.length === 0,
    approvedUrls,
    unapprovedUrls,
  };
}
