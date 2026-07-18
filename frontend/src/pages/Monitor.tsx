import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, Eye, EyeOff, Loader2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/StatusBadge";
import { useDrowsinessDetection, type DetectionEvent } from "@/hooks/useDrowsinessDetection";
import { Alarm } from "@/lib/alarm";
import { api } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { CreateEventInput } from "@/types/session";

const BATCH_FLUSH_MS = 2500;

const EVENT_LABEL: Record<CreateEventInput["type"], string> = {
  blink: "Blink",
  yawn: "Yawn detected",
  drowsy_warning: "Drowsiness warning",
  alert: "ALERT — eyes closed",
};

export function Monitor() {
  useDocumentTitle("Live Monitor — DriveAlert");

  const [sessionActive, setSessionActive] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [recentEvents, setRecentEvents] = useState<{ label: string; time: string }[]>([]);

  const pendingEventsRef = useRef<CreateEventInput[]>([]);
  const sessionIdRef = useRef<string | null>(null);
  const alarmRef = useRef<Alarm | null>(null);
  if (!alarmRef.current) alarmRef.current = new Alarm();

  const handleEvent = useCallback((event: DetectionEvent) => {
    pendingEventsRef.current.push({ type: event.type, durationMs: event.durationMs });
    setRecentEvents((prev) =>
      [{ label: EVENT_LABEL[event.type], time: new Date().toLocaleTimeString() }, ...prev].slice(0, 6)
    );
  }, []);

  const {
    videoRef,
    canvasRef,
    status,
    modelsLoaded,
    loadProgress,
    error: detectionError,
    ear,
    mar,
    stats,
    resetStats,
    retryCamera,
  } = useDrowsinessDetection({ active: sessionActive, showLandmarks, demoMode, onEvent: handleEvent });

  useEffect(() => {
    if ((status === "camera_denied" || status === "camera_unavailable") && sessionActive && !demoMode) {
      setDemoMode(true);
    }
  }, [demoMode, sessionActive, status]);

  // Session timer
  useEffect(() => {
    if (!sessionActive || sessionStartedAt === null) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - sessionStartedAt);
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionActive, sessionStartedAt]);

  // Flush batched events to the backend periodically.
  const flushEvents = useCallback(async () => {
    const sid = sessionIdRef.current;
    if (!sid || pendingEventsRef.current.length === 0) return;
    const batch = pendingEventsRef.current;
    pendingEventsRef.current = [];
    try {
      await api.logEventsBatch(sid, batch);
    } catch (err) {
      console.error("Failed to log events", err);
    }
  }, []);

  useEffect(() => {
    if (!sessionActive) return;
    const id = window.setInterval(() => void flushEvents(), BATCH_FLUSH_MS);
    return () => window.clearInterval(id);
  }, [sessionActive, flushEvents]);

  // Alarm control tied to ALERT status.
  useEffect(() => {
    if (status === "alert") {
      alarmRef.current?.start();
    } else {
      alarmRef.current?.stop();
    }
  }, [status]);

  useEffect(() => {
    return () => {
      alarmRef.current?.stop();
    };
  }, []);

  const handleStart = useCallback(async () => {
    setApiError(null);
    setBusy(true);
    try {
      const session = await api.createSession();
      sessionIdRef.current = session.id;
      setSessionId(session.id);
      setSessionStartedAt(Date.now());
      setElapsedMs(0);
      resetStats();
      setRecentEvents([]);
      pendingEventsRef.current = [];
      setSessionActive(true);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to start session");
    } finally {
      setBusy(false);
    }
  }, [resetStats]);

  const handleStop = useCallback(async () => {
    setBusy(true);
    setSessionActive(false);
    alarmRef.current?.stop();
    try {
      await flushEvents();
      if (sessionIdRef.current) {
        await api.endSession(sessionIdRef.current);
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to end session");
    } finally {
      sessionIdRef.current = null;
      setSessionId(null);
      setSessionStartedAt(null);
      setBusy(false);
    }
  }, [flushEvents]);

  const isAlert = status === "alert";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {isAlert && (
        <div
          role="alert"
          aria-live="assertive"
          className="animate-alert-flash fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 text-white"
        >
          <AlertTriangle className="h-20 w-20" aria-hidden="true" />
          <p className="text-5xl font-black tracking-tight">WAKE UP!</p>
          <p className="text-lg font-medium">Drowsiness detected — pull over safely if you're driving.</p>
        </div>
      )}

      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Monitor</h1>
          <p className="text-sm text-muted-foreground">
            Start a session to begin real-time drowsiness detection.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={status} />
          {sessionActive ? (
            <Button variant="destructive" onClick={() => void handleStop()} disabled={busy}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CameraOff aria-hidden="true" />
              )}
              Stop Session
            </Button>
          ) : (
            <Button onClick={() => void handleStart()} disabled={busy || !modelsLoaded}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Camera aria-hidden="true" />
              )}
              Start Session
            </Button>
          )}
        </div>
      </div>

      {apiError && (
        <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {apiError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="relative aspect-video w-full bg-black">
              {!modelsLoaded && !detectionError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 text-white">
                  <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                  <p className="text-sm font-medium">Loading detection models…</p>
                  <div className="w-56">
                    <Progress value={loadProgress} />
                  </div>
                  <p className="text-xs text-white/60">{loadProgress}%</p>
                </div>
              )}

              {modelsLoaded && !sessionActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/70">
                  <Video className="h-10 w-10" aria-hidden="true" />
                  <p className="text-sm">Press "Start Session" to activate your webcam.</p>
                </div>
              )}

              {(status === "camera_denied" || status === "camera_unavailable") && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/95 px-6 text-center text-white">
                  <CameraOff className="h-10 w-10 text-destructive" aria-hidden="true" />
                  <p className="max-w-sm text-sm">{detectionError}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => void retryCamera()}>
                      Try Again
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setDemoMode(true)}>
                      Use Demo Mode
                    </Button>
                  </div>
                </div>
              )}

              {demoMode && sessionActive && (
                <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
                  <span className="rounded-full bg-primary/90 px-4 py-1.5 text-xs font-semibold text-white">
                    Demo mode active — camera unavailable, showing a simulated detection flow
                  </span>
                </div>
              )}

              {status === "no_face" && sessionActive && (
                <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
                  <span className="rounded-full bg-black/70 px-4 py-1.5 text-xs font-medium text-white">
                    No face detected — make sure your face is visible and well-lit
                  </span>
                </div>
              )}

              {status === "multiple_faces" && (
                <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
                  <span className="rounded-full bg-warning/90 px-4 py-1.5 text-xs font-semibold text-black">
                    Multiple faces detected — only one driver should be in frame
                  </span>
                </div>
              )}

              <video
                ref={videoRef}
                muted
                playsInline
                aria-label="Live webcam preview used for on-device drowsiness detection"
                className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
              />
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="absolute inset-0 h-full w-full -scale-x-100"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Duration</span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  {formatDuration(elapsedMs)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <Stat label="Blinks" value={stats.blinks} />
                <Stat label="Yawns" value={stats.yawns} />
                <Stat label="Drowsy warnings" value={stats.drowsyWarnings} />
                <Stat label="Alerts" value={stats.alerts} />
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-center">
                <div>
                  <p className="text-xs text-muted-foreground">EAR</p>
                  <p className="font-mono text-sm font-medium">{ear.toFixed(3)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">MAR</p>
                  <p className="font-mono text-sm font-medium">{mar.toFixed(3)}</p>
                </div>
              </div>
              {sessionId && (
                <p className="truncate text-center text-xs text-muted-foreground">
                  Session ID: {sessionId}
                </p>
              )}
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setShowLandmarks((v) => !v)}
              >
                {showLandmarks ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
                {showLandmarks ? "Hide" : "Show"} Landmarks
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Events</CardTitle>
            </CardHeader>
            <CardContent>
              {recentEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events yet this session.</p>
              ) : (
                <ul className="space-y-2">
                  {recentEvents.map((e, i) => (
                    <li key={i} className="flex items-center justify-between text-sm">
                      <span>{e.label}</span>
                      <span className="text-xs text-muted-foreground">{e.time}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-secondary/50 px-3 py-2">
      <p className="text-lg font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
