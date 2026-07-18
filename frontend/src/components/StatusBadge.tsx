import { AlertTriangle, CircleCheck, Loader2, Users } from "lucide-react";
import type { DetectionStatus } from "@/hooks/useDrowsinessDetection";
import { cn } from "@/lib/utils";

const CONFIG: Record<DetectionStatus, { label: string; className: string }> = {
  idle: { label: "Idle", className: "bg-secondary text-secondary-foreground" },
  loading_models: { label: "Loading models…", className: "bg-secondary text-secondary-foreground" },
  models_error: { label: "Model load failed", className: "bg-destructive text-destructive-foreground" },
  ready: { label: "Ready", className: "bg-secondary text-secondary-foreground" },
  requesting_camera: { label: "Requesting camera…", className: "bg-secondary text-secondary-foreground" },
  camera_denied: { label: "Camera denied", className: "bg-destructive text-destructive-foreground" },
  camera_unavailable: { label: "Camera unavailable", className: "bg-destructive text-destructive-foreground" },
  no_face: { label: "No face detected", className: "bg-muted text-muted-foreground" },
  multiple_faces: { label: "Multiple faces detected", className: "bg-warning text-black" },
  awake: { label: "Awake", className: "bg-success text-black" },
  drowsy_warning: { label: "Drowsy", className: "bg-warning text-black" },
  alert: { label: "ALERT", className: "bg-alert text-white" },
};

export function StatusBadge({ status }: { status: DetectionStatus }) {
  const config = CONFIG[status];
  const isLoading = status === "loading_models" || status === "requesting_camera";
  const isAlert = status === "alert";

  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold shadow-sm",
        config.className,
        isAlert && "animate-pulse"
      )}
    >
      {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {status === "awake" && <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />}
      {(status === "drowsy_warning" || status === "alert") && (
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {status === "multiple_faces" && <Users className="h-3.5 w-3.5" aria-hidden="true" />}
      {config.label}
    </span>
  );
}
