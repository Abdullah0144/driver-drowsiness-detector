import {
  CreateEventInput,
  CreateSessionInput,
  DrowsinessEvent,
  Session,
} from "../types/domain";

/**
 * Storage-agnostic contract for session persistence. Implemented by both the
 * JSON-file store (zero-setup fallback) and the MongoDB store, so the rest of
 * the app never needs to know which one is active.
 */
export interface SessionRepository {
  createSession(input: CreateSessionInput): Promise<Session>;
  addEvent(sessionId: string, input: CreateEventInput): Promise<DrowsinessEvent | null>;
  endSession(sessionId: string, endedAt?: string): Promise<Session | null>;
  listSessions(): Promise<Session[]>;
  getSession(sessionId: string): Promise<Session | null>;
}
