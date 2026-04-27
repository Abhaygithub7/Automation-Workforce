import type { ClientUrl, ExternalAuthorityUrl } from './types.js';

export interface UrlStore {
  addClientUrl(url: ClientUrl): Promise<void>;
  getClientUrls(clientId: string): Promise<ClientUrl[]>;
  findClientUrl(clientId: string, url: string): Promise<ClientUrl | null>;
  addExternalUrl(url: ExternalAuthorityUrl): Promise<void>;
  findExternalUrl(url: string): Promise<ExternalAuthorityUrl | null>;
  getExternalUrlsByDomain(domain: string): Promise<ExternalAuthorityUrl[]>;
  isApproved(clientId: string, url: string): Promise<boolean>;
}

export function createInMemoryUrlStore(): UrlStore {
  const clientUrls: ClientUrl[] = [];
  const externalUrls: ExternalAuthorityUrl[] = [];

  return {
    async addClientUrl(url) {
      clientUrls.push(url);
    },

    async getClientUrls(clientId) {
      return clientUrls.filter((u) => u.clientId === clientId);
    },

    async findClientUrl(clientId, url) {
      return clientUrls.find((u) => u.clientId === clientId && u.url === url) ?? null;
    },

    async addExternalUrl(url) {
      externalUrls.push(url);
    },

    async findExternalUrl(url) {
      return externalUrls.find((u) => u.url === url) ?? null;
    },

    async getExternalUrlsByDomain(domain) {
      return externalUrls.filter((u) => u.domain === domain);
    },

    async isApproved(clientId, url) {
      const clientMatch = clientUrls.find((u) => u.clientId === clientId && u.url === url);
      if (clientMatch) return true;

      const externalMatch = externalUrls.find((u) => u.url === url);
      if (externalMatch) return true;

      return false;
    },
  };
}
