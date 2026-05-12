import { IssueTokenApiResponse, IssueTokenResponse, NestError } from "@/types/api";

const FALLBACK_BASE_URL = "https://baas-staging-api.rigofinance.com/v1";
const DEFAULT_BASE_URL =
  process.env.RIGO_API_BASE_URL ||
  process.env.NEXT_PUBLIC_RIGO_API_BASE_URL ||
  FALLBACK_BASE_URL;
const DEFAULT_REQUEST_TIMEOUT_MS = 20000;
const TOKEN_REFRESH_BUFFER_MS = 30_000;
const STORAGE_KEYS = {
  clientId: "rigo_client_id",
  clientSecret: "rigo_client_secret",
  accessToken: "rigo_access_token",
  accessTokenExpiry: "rigo_access_token_expiry",
} as const;
export const RIGO_AUTH_CHANGED_EVENT = "rigo-auth-changed";

let inflightTokenRequest: Promise<string> | null = null;

function getPublicBaseUrl(): string {
  return process.env.NEXT_PUBLIC_RIGO_API_BASE_URL || DEFAULT_BASE_URL || FALLBACK_BASE_URL;
}

type QueryValue = string | number | boolean | undefined;

interface StoredCredentials {
  clientId: string;
  clientSecret: string;
}

function joinPath(base: string, path: string) {
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

function buildUrl(base: string, path: string, query?: Record<string, QueryValue>) {
  const url = new URL(joinPath(base, path));

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

function isBrowser() {
  return typeof window !== "undefined";
}

function emitAuthChanged() {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new CustomEvent(RIGO_AUTH_CHANGED_EVENT));
}

function readStorageValue(key: string) {
  if (!isBrowser()) {
    return "";
  }

  return window.localStorage.getItem(key) ?? "";
}

function writeStorageValue(key: string, value: string) {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(key, value);
}

function removeStorageValue(key: string) {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(key);
}

export function getStoredCredentials(): StoredCredentials | null {
  const clientId = readStorageValue(STORAGE_KEYS.clientId).trim();
  const clientSecret = readStorageValue(STORAGE_KEYS.clientSecret).trim();

  if (!clientId || !clientSecret) {
    return null;
  }

  return { clientId, clientSecret };
}

export function hasStoredCredentials() {
  return Boolean(getStoredCredentials());
}

export function saveCredentials(credentials: StoredCredentials) {
  writeStorageValue(STORAGE_KEYS.clientId, credentials.clientId.trim());
  writeStorageValue(STORAGE_KEYS.clientSecret, credentials.clientSecret.trim());
  clearStoredToken();
  emitAuthChanged();
}

export function clearCredentials() {
  removeStorageValue(STORAGE_KEYS.clientId);
  removeStorageValue(STORAGE_KEYS.clientSecret);
  clearStoredToken();
  emitAuthChanged();
}

function clearStoredToken() {
  removeStorageValue(STORAGE_KEYS.accessToken);
  removeStorageValue(STORAGE_KEYS.accessTokenExpiry);
  inflightTokenRequest = null;
}

function getStoredToken() {
  const accessToken = readStorageValue(STORAGE_KEYS.accessToken).trim();
  const expiresAt = Number(readStorageValue(STORAGE_KEYS.accessTokenExpiry));

  if (!accessToken || !Number.isFinite(expiresAt)) {
    return null;
  }

  if (Date.now() >= expiresAt - TOKEN_REFRESH_BUFFER_MS) {
    clearStoredToken();
    return null;
  }

  return accessToken;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      throw {
        statusCode: response.status,
        message: text.startsWith("<!DOCTYPE") ? "Received HTML instead of JSON." : "Response was not valid JSON.",
        error: response.statusText || "Invalid Response",
        raw: text,
      } satisfies NestError;
    }
  }

  if (!response.ok) {
    const payload = data as Partial<NestError> | null;
    const error: NestError = {
      statusCode: payload?.statusCode ?? response.status,
      message: payload?.message ?? "Request failed",
      error: payload?.error ?? response.statusText,
      raw: data,
    };
    throw error;
  }

  if (
    data &&
    typeof data === "object" &&
    "status" in data &&
    (data as { status?: unknown }).status === false &&
    "message" in data
  ) {
    const payload = data as {
      status?: boolean;
      message?: string | string[];
      error?: string;
      data?: unknown;
    };

    throw {
      statusCode: response.status,
      message: payload.message ?? "Request failed",
      error: payload.error ?? "Request Error",
      raw: data,
    } satisfies NestError;
  }

  return data as T;
}

interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  unauthenticated?: boolean;
  method?: "GET" | "POST";
  timeoutMs?: number;
}

async function fetchJson<T>(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });
    return await parseResponse<T>(response);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw {
        statusCode: 504,
        message: "Request timed out. Please retry.",
        error: "Gateway Timeout",
      } satisfies NestError;
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function parseExpiresIn(value: number | string) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value * 1000;
  }

  const normalized = String(value).trim().toLowerCase();
  const numericValue = Number.parseFloat(normalized);

  if (!Number.isFinite(numericValue)) {
    return 60 * 60 * 1000;
  }

  if (normalized.endsWith("ms")) {
    return numericValue;
  }
  if (normalized.endsWith("m")) {
    return numericValue * 60 * 1000;
  }
  if (normalized.endsWith("h")) {
    return numericValue * 60 * 60 * 1000;
  }
  if (normalized.endsWith("d")) {
    return numericValue * 24 * 60 * 60 * 1000;
  }

  return numericValue * 1000;
}

function normalizeIssueTokenResponse(
  result: IssueTokenResponse | IssueTokenApiResponse,
): IssueTokenResponse {
  if (
    result &&
    typeof result === "object" &&
    "status" in result &&
    "data" in result &&
    result.data &&
    typeof result.data === "object"
  ) {
    return result.data as IssueTokenResponse;
  }

  return result as IssueTokenResponse;
}

async function issueAccessToken(timeoutMs: number) {
  const credentials = getStoredCredentials();

  if (!credentials) {
    throw {
      statusCode: 401,
      message: "Add your client ID and client secret in Settings before testing secured endpoints.",
      error: "Missing Credentials",
    } satisfies NestError;
  }

  const tokenResult = await fetchJson<IssueTokenResponse | IssueTokenApiResponse>(
    buildUrl(getPublicBaseUrl(), "/auth/token"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    },
    timeoutMs,
  );

  const tokenResponse = normalizeIssueTokenResponse(tokenResult);
  const expiresAt = Date.now() + parseExpiresIn(tokenResponse.expiresIn);
  writeStorageValue(STORAGE_KEYS.accessToken, tokenResponse.accessToken);
  writeStorageValue(STORAGE_KEYS.accessTokenExpiry, String(expiresAt));
  return `${tokenResponse.tokenType || "Bearer"} ${tokenResponse.accessToken}`;
}

async function getAuthorizationHeader(timeoutMs: number) {
  const cachedToken = getStoredToken();
  if (cachedToken) {
    return `Bearer ${cachedToken}`;
  }

  if (!inflightTokenRequest) {
    inflightTokenRequest = issueAccessToken(timeoutMs)
      .finally(() => {
        inflightTokenRequest = null;
      });
  }

  return inflightTokenRequest;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}) {
  const { query, body, unauthenticated = false, method = "GET", timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS } = options;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (!unauthenticated) {
    headers.Authorization = await getAuthorizationHeader(timeoutMs);
  }

  const requestUrl = buildUrl(getPublicBaseUrl(), path, query);

  try {
    return await fetchJson<T>(
      requestUrl,
      {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      },
      timeoutMs,
    );
  } catch (error) {
    const typedError = error as NestError;
    if (!unauthenticated && typedError.statusCode === 401) {
      clearStoredToken();
      headers.Authorization = await getAuthorizationHeader(timeoutMs);
      return fetchJson<T>(
        requestUrl,
        {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
        },
        timeoutMs,
      );
    }
    throw error;
  }
}
