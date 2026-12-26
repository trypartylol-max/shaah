// SHAAH MCP: who is calling (pure helpers, no Deno or network).
// Two ways in: a personal link token (shm_…, in the URL path or as Bearer) or an OAuth access
// token that Supabase Auth issued to an AI after the person approved it in connect-ai.html.
export const LINK_TOKEN = /^shm_[0-9a-f]{48}$/;
export const METADATA_PATH = 'oauth-protected-resource';
const SLUG = 'shaah-mcp';

export type Credential = { kind: 'link' | 'oauth'; token: string } | { kind: 'none' };

// Path after the function name: '' is the shared address, anything else a personal link or the metadata.
export function subPath(url: string): string {
  const parts = new URL(url).pathname.split('/').filter(Boolean);
  const at = parts.lastIndexOf(SLUG);
  return (at < 0 ? parts : parts.slice(at + 1)).join('/');
}
export function credentialOf(url: string, authorization: string | null): Credential {
  const bearer = (authorization ?? '').replace(/^Bearer\s+/i, '').trim(), path = subPath(url);
  const link = [bearer, path].find((t) => LINK_TOKEN.test(t));
  if (link) return { kind: 'link', token: link };
  // A personal link never falls back to OAuth: a revoked link must simply stop working.
  if (!path && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(bearer)) return { kind: 'oauth', token: bearer };
  return { kind: 'none' };
}
// OAuth client named in a token that Supabase Auth has ALREADY verified. The app's own session tokens have none.
export function oauthClientOf(token: string): string | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const id = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '='))).client_id;
    return typeof id === 'string' && id ? id : null;
  } catch { return null; }
}
export const resourceUrl = (base: string) => `${base}/functions/v1/${SLUG}`;
// RFC 9728. `email` is the only scope: `openid` would need asymmetric signing keys in the project.
export function resourceMetadata(base: string) {
  return {
    resource: resourceUrl(base), resource_name: 'SHAAH', authorization_servers: [`${base}/auth/v1`],
    scopes_supported: ['email'], bearer_methods_supported: ['header'],
  };
}
export function challenge(base: string, invalid: boolean) {
  return `Bearer ${invalid ? 'error="invalid_token", ' : ''}scope="email", resource_metadata="${resourceUrl(base)}/${METADATA_PATH}"`;
}
