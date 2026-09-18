export interface JwtPayload {
  project_id?: string;
  account_id?: string;
  user_id?: string;
  profile_id?: string;
  exp?: number;
  iat?: number;
  sub?: string;
  [key: string]: unknown;
}

export function parseJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    // base64url → base64 → utf-8
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    );

    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map(
          (c) =>
            '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        )
        .join('')
    );

    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = parseJwt(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 < Date.now();
}

export function extractProjectId(token: string): string | null {
  return parseJwt(token)?.project_id ?? null;
}

export function extractUserId(token: string): string | null {
  return parseJwt(token)?.user_id ?? null;
}