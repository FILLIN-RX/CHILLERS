// A single typed HTTP client that wraps fetch with:
// - AbortSignal propagation (caller can abort; internal timeout aborts otherwise)
// - sensible defaults for JSON endpoints
// - a typed error class with status + body for easy branching in callers
//
// All service modules in src/services/*.ts should funnel their HTTP through here.

import { getAntiBotHeaders } from "@/lib/antibot";
import { API_BASE_URL } from "@/lib/api-base";

export const API_BASE_PATH = "/api";
const DEFAULT_TIMEOUT_MS = 12_000;
const SLOW_CONNECTION_TIMEOUT_MS = 35_000;

function getAdaptiveTimeout(): number {
  if (typeof navigator === "undefined") return DEFAULT_TIMEOUT_MS;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    mozConnection?: { saveData?: boolean; effectiveType?: string };
    webkitConnection?: { saveData?: boolean; effectiveType?: string };
  };
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
  if (!conn) return DEFAULT_TIMEOUT_MS;
  if (conn.saveData || conn.effectiveType === "slow-2g" || conn.effectiveType === "2g" || conn.effectiveType === "3g") {
    return SLOW_CONNECTION_TIMEOUT_MS;
  }
  return DEFAULT_TIMEOUT_MS;
}

/** Read NEXT_PUBLIC_API_URL at runtime on the client to resolve the backend origin for /uploads and absolute image URLs. */
export function getBackendOrigin(): string {
  const baseUrl = API_BASE_URL.replace(/\/api\/?$/, "");
  
  // Ensure the URL always starts with https:// (in case env var is misconfigured)
  if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
    return `https://${baseUrl}`;
  }
  
  return baseUrl;
}

export class HttpError extends Error {
  readonly status: number;
  readonly body: string;
  constructor(status: number, body: string, message?: string) {
    super(message || `HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}

export interface HttpJsonOptions {
  query?: Record<string, string | number | undefined | null>;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Override the default 12-000ms timeout. Set to 0 to disable. */
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  /** Skip the anti-bot header for endpoints authenticated by another mechanism. */
  antiBot?: boolean;
  body?: unknown;
  headers?: Record<string, string>;
  /** Next.js server-side Data Cache options (ignored in browser). */
  next?: { revalidate?: number | false; tags?: string[] };
  cache?: RequestCache;
}

function buildUrl(path: string, query?: HttpJsonOptions["query"]): string {
  let base = path;
  if (!path.startsWith("http")) {
    const isServer = typeof window === "undefined";
    if (isServer) {
      const cleanPath = path.startsWith(API_BASE_PATH) ? path.substring(API_BASE_PATH.length) : path;
      base = `${API_BASE_URL}${cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`}`;
    } else {
      base = path.startsWith(API_BASE_PATH)
        ? path
        : `${API_BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
    }
  }

  if (!query) return base;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  if (!qs) return base;
  return base.includes("?") ? `${base}&${qs}` : `${base}?${qs}`;
}

function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("chiller-auth-storage");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token || null;
  } catch {
    return null;
  }
}

/**
 * Typed JSON over fetch. Throws HttpError on non-2xx, DOMException("AbortError") on abort.
 * Caches nothing — caching belongs to TanStack Query at the call site.
 */
export async function httpJson<T>(path: string, options: HttpJsonOptions = {}): Promise<T> {
  const url = buildUrl(path, options.query);
  const ctrl = new AbortController();
  const timeoutMs = options.timeoutMs ?? getAdaptiveTimeout();
  const timer = timeoutMs > 0 ? setTimeout(() => ctrl.abort(), timeoutMs) : null;

  // Propagate external aborts into the internal controller.
  const onExternalAbort = () => ctrl.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", onExternalAbort, { once: true });

  const storedToken = getStoredAuthToken();
  const authHeader =
    storedToken && !options.headers?.Authorization && !options.headers?.authorization
      ? { Authorization: `Bearer ${storedToken}` }
      : {};

  try {
    const isServer = typeof window === "undefined";
    const res = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options.antiBot === false ? {} : getAntiBotHeaders()),
        ...authHeader,
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      } as Record<string, string>,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: ctrl.signal,
      ...(isServer && options.next ? { next: options.next } : {}),
      ...(options.cache ? { cache: options.cache } : {}),
    });

    if (!res.ok) {
      let bodyText = "";
      try {
        bodyText = await res.text();
      } catch {
        /* ignore */
      }
      throw new HttpError(res.status, bodyText);
    }

    // Caller wants raw response (e.g. file stream).
    if ((options as { raw?: boolean }).raw) {
      return res as unknown as T;
    }

    return (await res.json()) as T;
  } finally {
    if (timer) clearTimeout(timer);
    options.signal?.removeEventListener("abort", onExternalAbort);
  }
}

/** Convert a relative image URL (/uploads/...) into an absolute backend URL on the client. */
export function resolveImageUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/") || url.startsWith(API_BASE_PATH)) {
    return `${getBackendOrigin()}${url}`;
  }
  return url;
}
