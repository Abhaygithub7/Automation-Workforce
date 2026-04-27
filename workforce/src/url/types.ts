export interface ClientUrl {
  id: string;
  clientId: string;
  url: string;
  title?: string;
  contentType: 'blog' | 'landing_page' | 'case_study' | 'resource';
  summary?: string;
  keywords: string[];
  lastVerifiedAt?: Date;
  createdAt: Date;
}

export interface ExternalAuthorityUrl {
  id: string;
  domain: string;
  url: string;
  title?: string;
  summary?: string;
  category?: string;
  trustScore: number;
  sourceType: 'manual' | 'serp';
  createdAt: Date;
}

export interface UrlValidationResult {
  passed: boolean;
  approvedUrls: string[];
  unapprovedUrls: string[];
}
