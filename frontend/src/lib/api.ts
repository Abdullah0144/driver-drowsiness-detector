import type { CreateEventInput, DrowsinessEvent, Session } from "@/types/session";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // response body wasn't JSON; keep default message
    }
    throw new ApiError(res.status, message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  createSession(): Promise<Session> {
    return request<Session>("/sessions", { method: "POST", body: JSON.stringify({}) });
  },

  endSession(sessionId: string): Promise<Session> {
    return request<Session>(`/sessions/${sessionId}`, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
  },

  logEvent(sessionId: string, event: CreateEventInput): Promise<DrowsinessEvent> {
    return request<DrowsinessEvent>(`/sessions/${sessionId}/events`, {
      method: "POST",
      body: JSON.stringify(event),
    });
  },

  logEventsBatch(sessionId: string, events: CreateEventInput[]): Promise<DrowsinessEvent[]> {
    return request<DrowsinessEvent[]>(`/sessions/${sessionId}/events`, {
      method: "POST",
      body: JSON.stringify({ events }),
    });
  },

  listSessions(): Promise<Session[]> {
    return request<Session[]>("/sessions");
  },

  getSession(sessionId: string): Promise<Session> {
    return request<Session>(`/sessions/${sessionId}`);
  },
};

export { ApiError };
