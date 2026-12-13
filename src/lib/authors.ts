// Decide whether a lesson `author` string names a person or an organization,
// so JSON-LD can type it correctly. Dependency-free (safe for client imports).

const ORG_PATTERN =
  /\b(team|project|network|institute|incubator|lab|guides?|github|carpentries|turing way|foundation|consortium|community|working group)\b/i;

export interface JsonLdAgent {
  '@type': 'Person' | 'Organization';
  name: string;
}

/** Split "A and B" / "A, B, C" into separate names; keep organizations whole. */
export function splitAuthors(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (ORG_PATTERN.test(trimmed)) return [trimmed];
  return trimmed
    .split(/\s*(?:,|;|\band\b|&)\s*/i)
    .map((n) => n.trim())
    .filter(Boolean);
}

export function authorAgents(raw: string): JsonLdAgent[] {
  return splitAuthors(raw).map((name) => ({
    '@type': ORG_PATTERN.test(name) ? 'Organization' : 'Person',
    name,
  }));
}
