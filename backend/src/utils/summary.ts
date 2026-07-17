import { DrowsinessEvent, SessionSummary } from "../types/domain";

export function computeSummary(
  events: DrowsinessEvent[],
  startedAt: string,
  endedAt: string | null
): SessionSummary {
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  const start = new Date(startedAt).getTime();

  return {
    durationMs: Math.max(0, end - start),
    totalAlerts: events.filter((e) => e.type === "alert").length,
    totalYawns: events.filter((e) => e.type === "yawn").length,
    totalDrowsyWarnings: events.filter((e) => e.type === "drowsy_warning").length,
    totalBlinks: events.filter((e) => e.type === "blink").length,
  };
}
