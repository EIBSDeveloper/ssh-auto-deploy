import { getToken, setToken, removeToken } from "@/utils/token";
import { reconnectRealtime } from "@/lib/realtime";

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || "https://basic-darksalmon-porpoise-57.hostingersite.com/api/v1").trim().replace(/\/+$/, "");
const withProtocol = /^https?:\/\//i.test(rawApiBase) ? rawApiBase : "https://" + rawApiBase;
const API_BASE = /\/api\/v1$/i.test(withProtocol) ? withProtocol : withProtocol + "/api/v1";
const PUBLIC_AUTH_PATHS = new Set(["/auth/login", "/auth/refresh"]);
let refreshPromise: Promise<string | null> | null = null;

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(message: string, status: number, code = "API_ERROR", details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  error?: { message?: string; code?: string; details?: unknown };
  message?: string;
};

function normalizePath(path: string): string {
  const value = path.startsWith("/") ? path : `/${path}`;
  return value.replace(/\/{2,}/g, "/");
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) {
        removeToken();
        return null;
      }
      const result = (await response.json()) as ApiEnvelope<{ accessToken: string }>;
      const token = result.data?.accessToken;
      if (!token) {
        removeToken();
        return null;
      }
      setToken(token, Boolean(localStorage.getItem("app_remember")));
      reconnectRealtime();
      return token;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const normalizedPath = normalizePath(path);
  const headers = new Headers(init.headers || {});
  const isPublicAuthPath = PUBLIC_AUTH_PATHS.has(normalizedPath);

  // Login/refresh must never inherit a stale access token from a previous session.
  // Protected requests receive the current access token from storage.
  const token = getToken();
  if (isPublicAuthPath) {
    headers.delete("Authorization");
  } else if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  const response = await fetch(`${API_BASE}${normalizedPath}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const refreshableAuthRequest = !PUBLIC_AUTH_PATHS.has(normalizedPath) && normalizedPath !== "/auth/logout";
  if (response.status === 401 && retry && refreshableAuthRequest) {
    const nextToken = await refreshAccessToken();
    if (nextToken) return request<T>(normalizedPath, init, false);
  }

  const payload = (await response.json().catch(() => ({}))) as ApiEnvelope<T>;
  if (!response.ok || payload.success === false) {
    throw new ApiError(
      payload.error?.message || payload.message || `Request failed (${response.status}).`,
      response.status,
      payload.error?.code || "API_ERROR",
      payload.error?.details,
    );
  }
  return payload.data as T;
}

export async function requestAuthenticatedBlob(path: string, retry = true): Promise<Blob> {
  // Media URLs can come from legacy database records and may already be absolute.
  // Never run an absolute URL through normalizePath(), because that collapses the
  // `://` in `http://` and can accidentally turn it into `${API_BASE}/http:/...`.
  const rawPath = String(path || '').trim();
  const isAbsoluteUrl = /^https?:\/\//i.test(rawPath);
  const normalizedPath = isAbsoluteUrl ? rawPath : normalizePath(rawPath);
  const token = getToken();
  const headers = new Headers();
  headers.set("Accept", "*/*");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(
    normalizedPath.startsWith("http://") || normalizedPath.startsWith("https://")
      ? normalizedPath
      : `${API_BASE}${normalizedPath}`,
    {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    },
  );

  if (response.status === 401 && retry) {
    const nextToken = await refreshAccessToken();
    if (nextToken) return requestAuthenticatedBlob(normalizedPath, false);
  }

  if (!response.ok) {
    throw new ApiError(`Unable to load protected media (${response.status}).`, response.status, "MEDIA_LOAD_FAILED");
  }

  return response.blob();
}

export const api = {
  get: <T>(path: string, params?: Record<string, string | number | boolean | undefined>) => {
    const query = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, String(value));
    });
    const queryString = query.toString();
    return request<T>(`${path}${queryString ? `?${queryString}` : ""}`);
  },
  post: <T>(path: string, body: unknown) => request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, form: FormData) => request<T>(path, { method: "POST", body: form }),
};

export function getApiBaseUrl() {
  return API_BASE;
}



