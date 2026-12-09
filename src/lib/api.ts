import type {
  ApiEnvelope,
  ApiFailure,
  EventRecord,
  PageResult,
  SessionTokens,
} from "@/lib/types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001/api/v1"
).replace(/\/+$/, "");

let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshPromise: Promise<string> | null = null;

export class ApiError extends Error {
  status: number;
  code?: string;
  details: unknown[];

  constructor(status: number, message: string, code?: string, details: unknown[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setTokens(tokens: Pick<SessionTokens, "accessToken" | "refreshToken">) {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem("iaba-refresh-token", tokens.refreshToken);
  }
}

export function setRefreshToken(token: string | null) {
  refreshToken = token;
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
  refreshPromise = null;
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem("iaba-refresh-token");
  }
}

function isEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return Boolean(value && typeof value === "object" && "success" in value && "data" in value);
}

function makeError(status: number, body: ApiFailure | null): ApiError {
  const message = Array.isArray(body?.message)
    ? body.message.join(", ")
    : body?.message || `Request failed with status ${status}`;
  return new ApiError(
    status,
    message,
    body?.code ?? body?.error?.code,
    body?.error?.details ?? [],
  );
}

async function parseResponse<T>(response: Response, preserveEnvelope = false): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw makeError(
      response.status,
      body && typeof body === "object" ? (body as ApiFailure) : null,
    );
  }

  if (isEnvelope<T>(body)) return (preserveEnvelope ? body : body.data) as T;
  return body as T;
}

async function performRefresh(): Promise<string> {
  if (!refreshToken) throw new ApiError(401, "Session expired. Please sign in again.");
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      const tokens = await parseResponse<SessionTokens>(response);
      accessToken = tokens.accessToken;
      refreshToken = tokens.refreshToken;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("iaba-refresh-token", tokens.refreshToken);
      }
      return tokens.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function requestRaw<T>(
  path: string,
  init: RequestInit = {},
  retryAfterRefresh = true,
  preserveEnvelope = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "Tidak dapat terhubung ke backend. Periksa koneksi dan alamat API.",
      "NETWORK_ERROR",
    );
  }

  if (
    response.status === 401 &&
    retryAfterRefresh &&
    refreshToken &&
    !path.startsWith("/auth/")
  ) {
    try {
      await performRefresh();
      return requestRaw<T>(path, init, false, preserveEnvelope);
    } catch (error) {
      clearTokens();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("iaba:session-expired"));
      }
      throw error;
    }
  }

  return parseResponse<T>(response, preserveEnvelope);
}

function queryString(params: object) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
}

export const api = {
  get<T>(path: string) {
    return requestRaw<T>(path);
  },
  post<T>(path: string, body?: unknown) {
    return requestRaw<T>(path, {
      method: "POST",
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  },
  patch<T>(path: string, body: unknown) {
    return requestRaw<T>(path, { method: "PATCH", body: JSON.stringify(body) });
  },
  delete<T>(path: string) {
    return requestRaw<T>(path, { method: "DELETE" });
  },
  page<T>(path: string, params: object) {
    return requestRaw<ApiEnvelope<T[]>>(
      `${path}${queryString(params)}`,
      {},
      true,
      true,
    ).then((result) => {
      if (!result.meta) {
        throw new ApiError(500, "Backend tidak mengirim metadata pagination.", "INVALID_RESPONSE");
      }
      return { items: result.data, meta: result.meta } satisfies PageResult<T>;
    });
  },
  async csv(path: string, params: object, filename: string) {
    const response = await requestRaw<string>(`${path}${queryString(params)}`, {
      headers: { Accept: "text/csv" },
    });
    const blob = new Blob([response], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  },
};

export async function loginRequest(username: string, password: string) {
  const response = await requestRaw<SessionTokens>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
    headers: { "Content-Type": "application/json" },
  });
  setTokens(response);
  return response;
}

export function selectedEventFromStorage(events: EventRecord[]) {
  if (typeof window === "undefined") return events[0]?._id ?? "";
  const saved = window.localStorage.getItem("iaba-selected-event");
  return events.some((event) => event._id === saved) ? saved! : events[0]?._id ?? "";
}

export function saveSelectedEvent(id: string) {
  if (typeof window !== "undefined") window.localStorage.setItem("iaba-selected-event", id);
}
