import { useCallback, useEffect, useRef, useState } from "react";
import * as faceapi from "@vladmandic/face-api";
import { eyeAspectRatio, mouthAspectRatio } from "@/lib/landmarks";
import type { EventType } from "@/types/session";

export type DetectionStatus =
  | "idle"
  | "loading_models"
  | "models_error"
  | "ready"
  | "requesting_camera"
  | "camera_denied"
  | "camera_unavailable"
  | "no_face"
  | "multiple_faces"
  | "awake"
  | "drowsy_warning"
  | "alert";

export interface DetectionEvent {
  type: EventType;
  durationMs?: number;
}

export interface DetectionStats {
  blinks: number;
  yawns: number;
  drowsyWarnings: number;
  alerts: number;
}

interface UseDrowsinessDetectionOptions {
  /** Whether the webcam + detection loop should be running. */
  active: boolean;
  /** Whether to draw landmark overlays on the canvas. */
  showLandmarks: boolean;
  /** Whether to run a synthetic demo mode instead of requesting the camera. */
  demoMode?: boolean;
  onEvent?: (event: DetectionEvent) => void;
  earThreshold?: number;
  drowsyMs?: number;
  alertMs?: number;
  marThreshold?: number;
  yawnMs?: number;
  /** Detection tick interval in ms. ~100ms gives ~10fps. */
  intervalMs?: number;
}

const MODEL_URL = "/models";
const MIN_BLINK_MS = 80;

export function useDrowsinessDetection({
  active,
  showLandmarks,
  demoMode = false,
  onEvent,
  earThreshold = 0.25,
  drowsyMs = 1500,
  alertMs = 3000,
  marThreshold = 0.55,
  yawnMs = 800,
  intervalMs = 100,
}: UseDrowsinessDetectionOptions) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const isProcessingRef = useRef(false);

  const eyesClosedSinceRef = useRef<number | null>(null);
  const alertEmittedRef = useRef(false);
  const drowsyEmittedRef = useRef(false);
  const mouthOpenSinceRef = useRef<number | null>(null);
  const yawnEmittedRef = useRef(false);
  const demoPhaseRef = useRef(0);

  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const showLandmarksRef = useRef(showLandmarks);
  showLandmarksRef.current = showLandmarks;
  const demoModeRef = useRef(demoMode);
  demoModeRef.current = demoMode;

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [status, setStatus] = useState<DetectionStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [ear, setEar] = useState(0);
  const [mar, setMar] = useState(0);
  const [expression, setExpression] = useState<string | null>(null);
  const [stats, setStats] = useState<DetectionStats>({
    blinks: 0,
    yawns: 0,
    drowsyWarnings: 0,
    alerts: 0,
  });

  const resetStats = useCallback(() => {
    setStats({ blinks: 0, yawns: 0, drowsyWarnings: 0, alerts: 0 });
  }, []);

  // Load models once on mount.
  useEffect(() => {
    let cancelled = false;

    async function loadModels() {
      setStatus("loading_models");
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        if (cancelled) return;
        setLoadProgress(33);

        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
        if (cancelled) return;
        setLoadProgress(66);

        await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
        if (cancelled) return;
        setLoadProgress(100);

        setModelsLoaded(true);
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to load face-api models", err);
        setError("Failed to load detection models. Please refresh the page.");
        setStatus("models_error");
      }
    }

    void loadModels();
    return () => {
      cancelled = true;
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    eyesClosedSinceRef.current = null;
    mouthOpenSinceRef.current = null;
    alertEmittedRef.current = false;
    drowsyEmittedRef.current = false;
    yawnEmittedRef.current = false;
  }, []);

  const runDetectionTick = useCallback(async () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    try {
      if (demoModeRef.current) {
        const canvas = canvasRef.current;
        const now = performance.now();
        const phase = (now / 1000) % 12;
        const demoEar = phase < 3 ? 0.2 : phase < 6 ? 0.26 : phase < 9 ? 0.34 : 0.29;
        const demoMar = phase < 4 ? 0.18 : phase < 8 ? 0.6 : 0.24;

        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#101010";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = "#f9fafb";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(canvas.width / 2, canvas.height / 2, 90, 120, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(canvas.width / 2 - 28, canvas.height / 2 - 20, 8, 0, Math.PI * 2);
            ctx.arc(canvas.width / 2 + 28, canvas.height / 2 - 20, 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(canvas.width / 2 - 24, canvas.height / 2 + 28);
            ctx.quadraticCurveTo(canvas.width / 2, canvas.height / 2 + 50, canvas.width / 2 + 24, canvas.height / 2 + 28);
            ctx.stroke();
          }
        }

        setEar(demoEar);
        setMar(demoMar);

        if (phase < 3) {
          setStatus("alert");
          if (!alertEmittedRef.current) {
            alertEmittedRef.current = true;
            onEventRef.current?.({ type: "alert", durationMs: 1800 });
            setStats((s) => ({ ...s, alerts: s.alerts + 1 }));
          }
        } else if (phase < 6) {
          setStatus("drowsy_warning");
          if (!drowsyEmittedRef.current) {
            drowsyEmittedRef.current = true;
            onEventRef.current?.({ type: "drowsy_warning", durationMs: 1300 });
            setStats((s) => ({ ...s, drowsyWarnings: s.drowsyWarnings + 1 }));
          }
        } else {
          setStatus("awake");
          alertEmittedRef.current = false;
          drowsyEmittedRef.current = false;
          if (phase > 9 && demoPhaseRef.current < 1) {
            onEventRef.current?.({ type: "blink" });
            setStats((s) => ({ ...s, blinks: s.blinks + 1 }));
          }
        }

        demoPhaseRef.current = phase > 9 ? 1 : 0;
        return;
      }

      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceExpressions();

      const canvas = canvasRef.current;
      if (canvas && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext("2d");
        ctx?.clearRect(0, 0, canvas.width, canvas.height);

        if (showLandmarksRef.current && detections.length > 0) {
          faceapi.draw.drawFaceLandmarks(canvas, detections);
        }
      }

      const now = performance.now();

      if (detections.length === 0) {
        setStatus("no_face");
        setEar(0);
        setMar(0);
        setExpression(null);
        eyesClosedSinceRef.current = null;
        mouthOpenSinceRef.current = null;
        alertEmittedRef.current = false;
        drowsyEmittedRef.current = false;
        yawnEmittedRef.current = false;
        return;
      }

      if (detections.length > 1) {
        setStatus("multiple_faces");
        eyesClosedSinceRef.current = null;
        mouthOpenSinceRef.current = null;
        alertEmittedRef.current = false;
        drowsyEmittedRef.current = false;
        yawnEmittedRef.current = false;
        return;
      }

      const detection = detections[0];
      const landmarks = detection.landmarks;
      const leftEar = eyeAspectRatio(landmarks.getLeftEye());
      const rightEar = eyeAspectRatio(landmarks.getRightEye());
      const currentEar = (leftEar + rightEar) / 2;
      const currentMar = mouthAspectRatio(landmarks.getMouth());

      setEar(currentEar);
      setMar(currentMar);

      const sortedExpressions = Object.entries(detection.expressions).sort((a, b) => b[1] - a[1]);
      setExpression(sortedExpressions[0]?.[0] ?? null);

      // --- Eyes: AWAKE -> DROWSY_WARNING -> ALERT state machine ---
      const eyesClosed = currentEar < earThreshold;
      let nextStatus: DetectionStatus = "awake";

      if (eyesClosed) {
        if (eyesClosedSinceRef.current === null) {
          eyesClosedSinceRef.current = now;
        }
        const elapsed = now - eyesClosedSinceRef.current;

        if (elapsed >= alertMs) {
          nextStatus = "alert";
          if (!alertEmittedRef.current) {
            alertEmittedRef.current = true;
            onEventRef.current?.({ type: "alert", durationMs: elapsed });
            setStats((s) => ({ ...s, alerts: s.alerts + 1 }));
          }
        } else if (elapsed >= drowsyMs) {
          nextStatus = "drowsy_warning";
          if (!drowsyEmittedRef.current) {
            drowsyEmittedRef.current = true;
            onEventRef.current?.({ type: "drowsy_warning", durationMs: elapsed });
            setStats((s) => ({ ...s, drowsyWarnings: s.drowsyWarnings + 1 }));
          }
        } else {
          nextStatus = "awake";
        }
      } else {
        if (eyesClosedSinceRef.current !== null) {
          const elapsed = now - eyesClosedSinceRef.current;
          if (elapsed >= MIN_BLINK_MS && elapsed < drowsyMs) {
            onEventRef.current?.({ type: "blink" });
            setStats((s) => ({ ...s, blinks: s.blinks + 1 }));
          }
        }
        eyesClosedSinceRef.current = null;
        alertEmittedRef.current = false;
        drowsyEmittedRef.current = false;
        nextStatus = "awake";
      }

      setStatus(nextStatus);

      // --- Mouth: yawn detection (independent of eye state machine) ---
      const mouthOpen = currentMar > marThreshold;
      if (mouthOpen) {
        if (mouthOpenSinceRef.current === null) {
          mouthOpenSinceRef.current = now;
        }
        const elapsed = now - mouthOpenSinceRef.current;
        if (elapsed >= yawnMs && !yawnEmittedRef.current) {
          yawnEmittedRef.current = true;
          onEventRef.current?.({ type: "yawn", durationMs: elapsed });
          setStats((s) => ({ ...s, yawns: s.yawns + 1 }));
        }
      } else {
        mouthOpenSinceRef.current = null;
        yawnEmittedRef.current = false;
      }
    } catch (err) {
      console.error("Detection tick failed", err);
    } finally {
      isProcessingRef.current = false;
    }
  }, [alertMs, drowsyMs, earThreshold, marThreshold, yawnMs]);

  const startCamera = useCallback(async () => {
    setError(null);
    if (demoModeRef.current) {
      setStatus("ready");
      intervalRef.current = window.setInterval(() => {
        void runDetectionTick();
      }, intervalMs);
      return;
    }

    setStatus("requesting_camera");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setStatus("ready");
      intervalRef.current = window.setInterval(() => {
        void runDetectionTick();
      }, intervalMs);
    } catch (err) {
      const domErr = err as DOMException;
      if (domErr.name === "NotAllowedError" || domErr.name === "PermissionDeniedError") {
        setStatus("camera_denied");
        setError("Camera access was denied. Please allow camera permissions and try again.");
      } else if (domErr.name === "NotFoundError" || domErr.name === "DevicesNotFoundError") {
        setStatus("camera_unavailable");
        setError("No camera device was found on this system.");
      } else {
        setStatus("camera_unavailable");
        setError(domErr.message || "Unable to access the camera.");
      }
    }
  }, [intervalMs, runDetectionTick]);

  useEffect(() => {
    if (active && modelsLoaded) {
      void startCamera();
    } else if (!active) {
      stopCamera();
      setStatus(modelsLoaded ? "ready" : "idle");
    }
  }, [active, modelsLoaded, startCamera, stopCamera]);

  useEffect(() => stopCamera, [stopCamera]);

  return {
    videoRef,
    canvasRef,
    status,
    modelsLoaded,
    loadProgress,
    error,
    ear,
    mar,
    expression,
    stats,
    resetStats,
    retryCamera: startCamera,
  };
}
