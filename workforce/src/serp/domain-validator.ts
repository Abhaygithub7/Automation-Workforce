export interface DomainValidationResult {
  valid: boolean;
  domain: string;
  url: string;
  reason?: string;
}

export function validateDomain(input: string): DomainValidationResult {
  let url: string;
  try {
    // Add https:// if no protocol
    if (!/^https?:\/\//i.test(input)) {
      url = `https://${input}`;
    } else {
      url = input;
    }
    const parsed = new URL(url);
    const domain = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    // Reject localhost
    if (domain === 'localhost') {
      return { valid: false, domain: '', url: '', reason: 'Localhost not allowed' };
    }

    // Reject IP addresses
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) {
      return { valid: false, domain: '', url: '', reason: 'IP addresses not allowed' };
    }

    // Require a valid TLD (must contain a dot)
    if (!domain.includes('.')) {
      return { valid: false, domain: '', url: '', reason: 'No valid TLD found' };
    }

    return {
      valid: true,
      domain,
      url: `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, ''),
    };
  } catch {
    return { valid: false, domain: '', url: '', reason: 'Invalid URL' };
  }
}
