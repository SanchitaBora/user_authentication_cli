/** Redact credential-like fields in arbitrary JSON returned by Canvas APIs. */
const sensitive = /(?:^|[_-])(cookie|cookies|authorization|password|secret|token|access_token|refresh_token|id_token|sessiondata|storageState|set-cookie|csrf)(?:$|[_-])/i;
const exact = /^(value|cookieHeader)$/i;
export function redactSecrets(input, depth = 0) {
  if (depth > 30) return '[REDACTED: depth limit]';
  if (Array.isArray(input)) return input.map(x => redactSecrets(x, depth + 1));
  if (input && typeof input === 'object') return Object.fromEntries(Object.entries(input).map(([k,v]) => [k, sensitive.test(k) || exact.test(k) ? '[REDACTED]' : redactSecrets(v, depth+1)]));
  if (typeof input === 'string') return input.replace(/(Bearer\s+)\S+/gi, '$1[REDACTED]').replace(/((?:Cookie|Authorization|Set-Cookie)\s*:\s*)[^\r\n]+/gi,'$1[REDACTED]');
  return input;
}
