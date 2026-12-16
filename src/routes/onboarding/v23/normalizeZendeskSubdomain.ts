/** Zendesk host labels use a single token, e.g. "apple support" → "apple". */
export function normalizeZendeskSubdomain(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const firstToken = trimmed.split(/\s+/)[0] ?? trimmed;
  return firstToken.toLowerCase().replace(/[^a-z0-9-]/g, '');
}

export function zendeskHostFromSubdomain(raw: string, fallback = 'modemax'): string {
  const normalized = normalizeZendeskSubdomain(raw);
  return `${normalized || fallback}.zendesk.com`;
}
