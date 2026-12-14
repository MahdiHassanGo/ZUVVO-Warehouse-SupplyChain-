const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");

function resolveApiBase(): string {
  if (API_BASE) return API_BASE;
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    throw new ApiError(
      0,
      "Backend API is not configured. Set NEXT_PUBLIC_API_URL on Vercel and redeploy."
    );
  }
  return "http://localhost:8000";
}

const ACCESS_KEY = "zuvvo_access_token";
const REFRESH_KEY = "zuvvo_refresh_token";
const SUPERADMIN_KEY = "zuvvo_superadmin_token";

export function getSuperadminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SUPERADMIN_KEY);
}

export function setSuperadminToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SUPERADMIN_KEY, token);
}

export function clearSuperadminToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SUPERADMIN_KEY);
}

export async function superadminFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getSuperadminToken();
  const headers = new Headers(init.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${resolveApiBase()}${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const err = await res.json();
      detail = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function getStoredTokens() {
  if (typeof window === "undefined") return { access: null, refresh: null };
  return {
    access: localStorage.getItem(ACCESS_KEY),
    refresh: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(access: string, refresh: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const { refresh } = getStoredTokens();
  if (!refresh) return null;
  const res = await fetch(`${resolveApiBase()}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
  });
  if (!res.ok) {
    clearStoredTokens();
    return null;
  }
  const data = await res.json();
  setStoredTokens(data.access_token, data.refresh_token);
  return data.access_token;
}

export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
  retry = true
): Promise<T> {
  const { access } = getStoredTokens();
  const headers = new Headers(init.headers || {});
  if (access && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${access}`);
  }
  if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${resolveApiBase()}${path}`, { ...init, headers });
  if (res.status === 401 && retry) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiFetch<T>(path, init, false);
    }
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const err = await res.json();
      detail = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function downloadApiFile(path: string, filename: string) {
  const { access } = getStoredTokens();
  const res = await fetch(`${resolveApiBase()}${path}`, {
    headers: access ? { Authorization: `Bearer ${access}` } : {},
  });
  if (!res.ok) throw new ApiError(res.status, "Export download failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
