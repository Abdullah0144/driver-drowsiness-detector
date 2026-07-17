import { Schema, model, Document } from "mongoose";
import { randomUUID } from "crypto";
import { DrowsinessEvent, EventType, SessionSummary } from "../types/domain";

interface SessionDoc extends Document {
  id: string;
  startedAt: string;
  endedAt: string | null;
  events: DrowsinessEvent[];
  summary: SessionSummary;
}

const eventSchema = new Schema<DrowsinessEvent>(
  {
    id: { type: String, default: () => randomUUID() },
    type: {
      type: String,
      enum: ["drowsy_warning", "alert", "yawn", "blink"] as EventType[],
      required: true,
    },
    timestamp: { type: String, required: true },
    durationMs: { type: Number, required: false },
    meta: { type: Schema.Types.Mixed, required: false },
  },
  { _id: false }
);

const summarySchema = new Schema<SessionSummary>(
  {
    durationMs: { type: Number, default: 0 },
    totalAlerts: { type: Number, default: 0 },
    totalYawns: { type: Number, default: 0 },
    totalDrowsyWarnings: { type: Number, default: 0 },
    totalBlinks: { type: Number, default: 0 },
  },
  { _id: false }
);

const sessionSchema = new Schema<SessionDoc>({
  id: { type: String, default: () => randomUUID(), unique: true, index: true },
  startedAt: { type: String, required: true },
  endedAt: { type: String, default: null },
  events: { type: [eventSchema], default: [] },
  summary: { type: summarySchema, default: () => ({}) },
});

export const SessionModel = model<SessionDoc>("Session", sessionSchema);
