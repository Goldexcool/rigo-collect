const DEFAULT_BASE_URL = process.env.RIGO_API_BASE_URL || process.env.NEXT_PUBLIC_RIGO_API_BASE_URL 

type TokenPayload = {
  accessToken?: string;
  token?: string;
  bearerToken?: string;
  expiresIn?: number;
  expires_in?: number;
  data?: {
    accessToken?: string;
    token?: string;
    bearerToken?: string;
    expiresIn?: number;
    expires_in?: number;
  };
};

type CachedToken = {
  token: string;
  expiresAt: number;
};

let cachedToken: CachedToken | null = null;

function getBaseUrl() {
  return process.env.RIGO_API_BASE_URL || process.env.NEXT_PUBLIC_RIGO_API_BASE_URL || DEFAULT_BASE_URL;
}

function getCredentials() {
  return {
    clientId: process.env.RIGO_CLIENT_ID,
    clientSecret: process.env.RIGO_CLIENT_SECRET,
  };
}

function extractToken(payload: TokenPayload) {
  const token =
    payload.accessToken ||
    payload.token ||
    payload.bearerToken ||
    payload.data?.accessToken ||
    payload.data?.token ||
    payload.data?.bearerToken;

  const expiresIn =
    payload.expiresIn ||
    payload.expires_in ||
    payload.data?.expiresIn ||
    payload.data?.expires_in ||
    3600;

  if (!token) {
    throw new Error("Token response did not include a bearer token.");
  }

  return {
    token,
    expiresIn,
  };
}

export function getServerAuthStatus() {
  const { clientId, clientSecret } = getCredentials();
  return {
    configured: Boolean(clientId && clientSecret),
  };
}

export async function getBearerToken() {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now) {
    return cachedToken.token;
  }

  const { clientId, clientSecret } = getCredentials();
  if (!clientId || !clientSecret) {
    throw new Error("Missing RIGO_CLIENT_ID or RIGO_CLIENT_SECRET.");
  }

  const response = await fetch(`${getBaseUrl()}/auth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      clientId,
      clientSecret,
    }),
    cache: "no-store",
  });

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as TokenPayload) : {};

  if (!response.ok) {
    throw new Error(`Token request failed with ${response.status}.`);
  }

  const { token, expiresIn } = extractToken(payload);
  cachedToken = {
    token,
    expiresAt: now + Math.max(expiresIn - 60, 60) * 1000,
  };

  return token;
}

export function getRigoBaseUrl() {
  return getBaseUrl();
}
