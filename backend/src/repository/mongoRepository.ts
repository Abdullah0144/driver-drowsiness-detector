import { randomUUID } from "crypto";
import { SessionRepository } from "./sessionRepository";
import { SessionModel } from "../models/sessionModel";
import {
  CreateEventInput,
  CreateSessionInput,
  DrowsinessEvent,
  Session,
} from "../types/domain";
import { computeSummary } from "../utils/summary";

export class MongoRepository implements SessionRepository {
  async createSession(input: CreateSessionInput): Promise<Session> {
    const startedAt = input.startedAt ?? new Date().toISOString();
    const doc = await SessionModel.create({
      id: randomUUID(),
      startedAt,
      endedAt: null,
      events: [],
      summary: computeSummary([], startedAt, null),
    });
    return toSession(doc);
  }

  async addEvent(sessionId: string, input: CreateEventInput): Promise<DrowsinessEvent | null> {
    const doc = await SessionModel.findOne({ id: sessionId });
    if (!doc) return null;

    const event: DrowsinessEvent = {
      id: randomUUID(),
      type: input.type,
      timestamp: input.timestamp ?? new Date().toISOString(),
      durationMs: input.durationMs,
      meta: input.meta,
    };
    doc.events.push(event);
    doc.summary = computeSummary(doc.events, doc.startedAt, doc.endedAt);
    await doc.save();
    return event;
  }

  async endSession(sessionId: string, endedAt?: string): Promise<Session | null> {
    const doc = await SessionModel.findOne({ id: sessionId });
    if (!doc) return null;

    doc.endedAt = endedAt ?? new Date().toISOString();
    doc.summary = computeSummary(doc.events, doc.startedAt, doc.endedAt);
    await doc.save();
    return toSession(doc);
  }

  async listSessions(): Promise<Session[]> {
    const docs = await SessionModel.find().sort({ startedAt: -1 });
    return docs.map(toSession);
  }

  async getSession(sessionId: string): Promise<Session | null> {
    const doc = await SessionModel.findOne({ id: sessionId });
    return doc ? toSession(doc) : null;
  }
}

function toSession(doc: {
  id: string;
  startedAt: string;
  endedAt: string | null;
  events: DrowsinessEvent[];
  summary: Session["summary"];
}): Session {
  return {
    id: doc.id,
    startedAt: doc.startedAt,
    endedAt: doc.endedAt,
    events: doc.events.map((e) => ({
      id: e.id,
      type: e.type,
      timestamp: e.timestamp,
      durationMs: e.durationMs,
      meta: e.meta,
    })),
    summary: doc.summary,
  };
}
