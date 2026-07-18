import { Link } from "react-router-dom";
import { AlertTriangle, Camera, Eye, Gauge, ShieldCheck, Timer, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

const stats = [
  { label: "Detection latency", value: "~100ms" },
  { label: "Runs entirely", value: "In-browser" },
  { label: "Landmark points", value: "68" },
  { label: "Setup required", value: "Zero" },
];

const steps = [
  {
    icon: Camera,
    title: "1. Watch the road, we watch you",
    body: "Grant webcam access and DriveAlert starts analyzing your face locally, right in the browser — no video ever leaves your device.",
  },
  {
    icon: Eye,
    title: "2. Track eyes & mouth in real time",
    body: "A neural network locates 68 facial landmarks per frame. We compute Eye Aspect Ratio (EAR) and Mouth Aspect Ratio (MAR) to detect closing eyes and yawns.",
  },
  {
    icon: AlertTriangle,
    title: "3. Escalate before it's too late",
    body: "A state machine tracks sustained eye closure — Awake → Drowsy Warning → Alert — and sounds a loud alarm with a full-screen warning the moment it matters.",
  },
];

const features = [
  {
    icon: Zap,
    title: "Real-time, on-device ML",
    body: "face-api.js runs a TinyFaceDetector + 68-point landmark model directly on the client for low-latency, private inference.",
  },
  {
    icon: Gauge,
    title: "EAR & MAR based logic",
    body: "Proven, research-backed metrics (Soukupova & Cech, 2016) drive drowsiness and yawn classification, not guesswork.",
  },
  {
    icon: ShieldCheck,
    title: "False-alarm resistant",
    body: "A blink never triggers an alert — only sustained eye closure past a calibrated threshold escalates the state machine.",
  },
  {
    icon: Timer,
    title: "Session analytics",
    body: "Every session and event is logged to the backend so you can review history, alert counts, and trends on the dashboard.",
  },
];

export function Landing() {
  useDocumentTitle("DriveAlert — Real-time driver drowsiness detection");

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      {/* Hero */}
      <section className="flex flex-col items-center gap-6 py-20 text-center sm:py-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-4 py-1.5 text-xs font-medium text-muted-foreground">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
          Client-side ML · No data leaves your browser
        </span>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
          Stay awake at the wheel.
          <br />
          <span className="text-primary/70">Catch drowsiness before it costs a life.</span>
        </h1>
        <p className="max-w-2xl text-balance text-lg text-muted-foreground">
          Drowsy driving causes tens of thousands of crashes every year. DriveAlert uses your
          webcam and real-time facial landmark analysis to detect closing eyes and yawns —
          sounding the alarm the moment fatigue sets in.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="text-base">
            <Link to="/monitor">Start Monitoring</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="text-base">
            <Link to="/dashboard">View Dashboard</Link>
          </Button>
        </div>
      </section>

      {/* Stats bar */}
      <section className="grid grid-cols-2 gap-4 border-y border-border py-8 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <div className="text-2xl font-bold text-foreground sm:text-3xl">{s.value}</div>
            <div className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Problem statement */}
      <section className="py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">The problem</h2>
          <p className="mt-4 text-muted-foreground">
            Drowsy driving impairs reaction time, judgment, and awareness in ways similar to
            driving under the influence — yet it's rarely enforced or monitored. Most fatigue
            crashes happen because drivers don't recognize the warning signs in themselves until
            it's too late. DriveAlert acts as an always-watching co-pilot, using nothing more than
            a laptop webcam to catch the earliest physical signs of fatigue: slow blinks,
            prolonged eye closure, and yawning.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-8">
        <h2 className="text-center text-3xl font-bold tracking-tight">How it works</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <Card
              key={step.title}
              className="border-border/80 transition-shadow duration-200 hover:shadow-md"
            >
              <CardHeader>
                <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <step.icon className="h-5.5 w-5.5" aria-hidden="true" />
                </div>
                <CardTitle className="text-lg">{step.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">{step.body}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">Under the hood</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {features.map((f) => (
            <div
              key={f.title}
              className="flex gap-4 rounded-xl border border-border p-5 transition-shadow duration-200 hover:shadow-md"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                <f.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-border bg-secondary/40 px-8 py-16 text-center">
        <h2 className="text-3xl font-bold tracking-tight">Ready to test it out?</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Jump into the monitor page, grant camera access, and start a live session. It takes less
          than 10 seconds to see it in action.
        </p>
        <Button asChild size="lg" className="mt-6 text-base">
          <Link to="/monitor">Start Monitoring Now</Link>
        </Button>
      </section>
    </div>
  );
}
