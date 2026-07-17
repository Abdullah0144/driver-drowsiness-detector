import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { SessionRepository } from "./sessionRepository";
import {
  CreateEventInput,
  CreateSessionInput,
  DrowsinessEvent,
  Session,
} from "../types/domain";
import { computeSummary } from "../utils/summary";

const DATA_DIR = path.join(__dirname, "..", "..", "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

interface DbShape {
  sessions: Session[];
}

/**
 * Simple JSON-file-backed store. Writes are serialized through a single
 * in-process promise chain so concurrent requests never interleave file
 * writes and corrupt the file.
 */
export class JsonFileRepository implements SessionRepository {
  private writeQueue: Promise<unknown> = Promise.resolve();

  private async ensureFile(): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(DATA_FILE);
    } catch {
      const initial: DbShape = { sessions: [] };
      await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), "utf-8");
    }
  }

  private async readDb(): Promise<DbShape> {
    await this.ensureFile();
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    try {
      return JSON.parse(raw) as DbShape;
    } catch {
      return { sessions: [] };
    }
  }

  private async writeDb(db: DbShape): Promise<void> {
    await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  }

  /** Serializes a read-modify-write cycle so concurrent calls don't race. */
  private mutate<T>(fn: (db: DbShape) => Promise<T> | T): Promise<T> {
    const run = this.writeQueue.then(async () => {
      const db = await this.readDb();
      const result = await fn(db);
      await this.writeDb(db);
      return result;
    });
    // Swallow errors in the chain itself so one failed write doesn't
    // permanently wedge the queue for subsequent calls.
    this.writeQueue = run.catch(() => undefined);
    return run;
  }

  async createSession(input: CreateSessionInput): Promise<Session> {
    return this.mutate((db) => {
      const startedAt = input.startedAt ?? new Date().toISOString();
      const session: Session = {
        id: randomUUID(),
        startedAt,
        endedAt: null,
        events: [],
        summary: computeSummary([], startedAt, null),
      };
      db.sessions.unshift(session);
      return session;
    });
  }

  async addEvent(sessionId: string, input: CreateEventInput): Promise<DrowsinessEvent | null> {
    return this.mutate((db) => {
      const session = db.sessions.find((s) => s.id === sessionId);
      if (!session) return null;

      const event: DrowsinessEvent = {
        id: randomUUID(),
        type: input.type,
        timestamp: input.timestamp ?? new Date().toISOString(),
        durationMs: input.durationMs,
        meta: input.meta,
      };
      session.events.push(event);
      session.summary = computeSummary(session.events, session.startedAt, session.endedAt);
      return event;
    });
  }

  async endSession(sessionId: string, endedAt?: string): Promise<Session | null> {
    return this.mutate((db) => {
      const session = db.sessions.find((s) => s.id === sessionId);
      if (!session) return null;

      session.endedAt = endedAt ?? new Date().toISOString();
      session.summary = computeSummary(session.events, session.startedAt, session.endedAt);
      return session;
    });
  }

  async listSessions(): Promise<Session[]> {
    const db = await this.readDb();
    return [...db.sessions].sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  }

  async getSession(sessionId: string): Promise<Session | null> {
    const db = await this.readDb();
    return db.sessions.find((s) => s.id === sessionId) ?? null;
  }
}
