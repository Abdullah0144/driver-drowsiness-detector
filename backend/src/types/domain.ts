export type EventType = "drowsy_warning" | "alert" | "yawn" | "blink";

export interface DrowsinessEvent {
  id: string;
  type: EventType;
  timestamp: string;
  /** Duration of the event in milliseconds, if applicable (e.g. how long eyes were closed) */
  durationMs?: number;
  meta?: Record<string, unknown>;
}

export interface SessionSummary {
  durationMs: number;
  totalAlerts: number;
  totalYawns: number;
  totalDrowsyWarnings: number;
  totalBlinks: number;
}

export interface Session {
  id: string;
  startedAt: string;
  endedAt: string | null;
  events: DrowsinessEvent[];
  summary: SessionSummary;
}

export interface CreateSessionInput {
  startedAt?: string;
}

export interface CreateEventInput {
  type: EventType;
  timestamp?: string;
  durationMs?: number;
  meta?: Record<string, unknown>;
}
