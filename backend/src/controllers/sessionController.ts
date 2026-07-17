import { Request, Response } from "express";
import { getRepository } from "../repository";
import { CreateEventInput, EventType } from "../types/domain";

type SessionParams = { id: string };

const VALID_EVENT_TYPES: EventType[] = ["drowsy_warning", "alert", "yawn", "blink"];

function isValidEventType(value: unknown): value is EventType {
  return typeof value === "string" && (VALID_EVENT_TYPES as string[]).includes(value);
}

function isValidIsoDate(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

export async function createSession(req: Request, res: Response): Promise<void> {
  const { startedAt } = req.body ?? {};

  if (startedAt !== undefined && !isValidIsoDate(startedAt)) {
    res.status(400).json({ error: "startedAt must be a valid ISO date string" });
    return;
  }

  const session = await getRepository().createSession({ startedAt });
  res.status(201).json(session);
}

function validateEventInput(e: unknown): string | null {
  const { type, timestamp, durationMs, meta } = (e ?? {}) as Record<string, unknown>;

  if (!isValidEventType(type)) {
    return `type must be one of: ${VALID_EVENT_TYPES.join(", ")}`;
  }
  if (timestamp !== undefined && !isValidIsoDate(timestamp)) {
    return "timestamp must be a valid ISO date string";
  }
  if (durationMs !== undefined && (typeof durationMs !== "number" || durationMs < 0)) {
    return "durationMs must be a non-negative number";
  }
  if (meta !== undefined && (typeof meta !== "object" || meta === null || Array.isArray(meta))) {
    return "meta must be an object";
  }
  return null;
}

/**
 * Accepts either a single event object or a batch `{ events: [...] }`, so the
 * frontend can log events individually or in a debounced batch against the
 * same endpoint.
 */
export async function addEvent(req: Request<SessionParams>, res: Response): Promise<void> {
  const { id } = req.params;
  const body = req.body ?? {};
  const isBatch = Array.isArray(body.events);
  const inputs: unknown[] = isBatch ? body.events : [body];

  if (isBatch && inputs.length === 0) {
    res.status(400).json({ error: "events must be a non-empty array" });
    return;
  }

  for (const e of inputs) {
    const error = validateEventInput(e);
    if (error) {
      res.status(400).json({ error });
      return;
    }
  }

  const repo = getRepository();
  const created = [];
  for (const e of inputs as CreateEventInput[]) {
    const event = await repo.addEvent(id, e);
    if (!event) {
      res.status(404).json({ error: `Session ${id} not found` });
      return;
    }
    created.push(event);
  }

  res.status(201).json(isBatch ? created : created[0]);
}

export async function endSession(req: Request<SessionParams>, res: Response): Promise<void> {
  const { id } = req.params;
  const { endedAt } = req.body ?? {};

  if (endedAt !== undefined && !isValidIsoDate(endedAt)) {
    res.status(400).json({ error: "endedAt must be a valid ISO date string" });
    return;
  }

  const session = await getRepository().endSession(id, endedAt);

  if (!session) {
    res.status(404).json({ error: `Session ${id} not found` });
    return;
  }

  res.status(200).json(session);
}

export async function listSessions(_req: Request, res: Response): Promise<void> {
  const sessions = await getRepository().listSessions();
  res.status(200).json(sessions);
}

export async function getSession(req: Request<SessionParams>, res: Response): Promise<void> {
  const { id } = req.params;
  const session = await getRepository().getSession(id);

  if (!session) {
    res.status(404).json({ error: `Session ${id} not found` });
    return;
  }

  res.status(200).json(session);
}
