export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";
const API_TIMEOUT_MS = 30_000;

export type AuthUser = {
  id: string;
  email: string;
};

export interface ApiFetchOptions extends RequestInit {
  timeout?: number;
  signal?: AbortSignal;
}

export async function apiFetch(path: string, init: ApiFetchOptions = {}) {
  const headers = new Headers(init.headers);
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;

  if (typeof window !== "undefined") {
    const token = localStorage.getItem("rcb_token");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const timeout = init.timeout ?? API_TIMEOUT_MS;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const combinedSignal = init.signal
    ? anySignal([init.signal, controller.signal])
    : controller.signal;

  try {
    return await fetch(url, {
      ...init,
      headers,
      credentials: "include",
      signal: combinedSignal
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      return controller.signal;
    }
    signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  }
  return controller.signal;
}

export async function readApiError(res: Response, fallback: string) {
  const json = await res.json().catch(() => ({}));
  if (typeof json?.error === "string") return json.error;
  if (json?.error) return JSON.stringify(json.error);
  return fallback;
}
