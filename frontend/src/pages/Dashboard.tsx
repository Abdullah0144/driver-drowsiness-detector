import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Clock3, Eye, Loader2, RefreshCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { formatDateTime, formatDuration } from "@/lib/format";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { cn } from "@/lib/utils";
import type { Session } from "@/types/session";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function Dashboard() {
  useDocumentTitle("Dashboard — DriveAlert");

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listSessions();
      setSessions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  const summary = useMemo(() => {
    const totalSessions = sessions.length;
    const totalAlerts = sessions.reduce((sum, session) => sum + session.summary.totalAlerts, 0);
    const totalYawns = sessions.reduce((sum, session) => sum + session.summary.totalYawns, 0);
    const totalDrowsyWarnings = sessions.reduce(
      (sum, session) => sum + session.summary.totalDrowsyWarnings,
      0
    );
    const chartData = sessions
      .slice()
      .reverse()
      .slice(0, 8)
      .map((session) => ({
        label: formatDateTime(session.startedAt),
        alerts: session.summary.totalAlerts,
        yawns: session.summary.totalYawns,
      }));

    return { totalSessions, totalAlerts, totalYawns, totalDrowsyWarnings, chartData };
  }, [sessions]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Session Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review recent monitoring sessions, alert counts, and fatigue trends.
          </p>
        </div>
        <Button variant="outline" onClick={() => void loadSessions()} disabled={loading}>
          <RefreshCcw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Sessions" value={summary.totalSessions} icon={Activity} />
        <StatCard title="Alerts" value={summary.totalAlerts} icon={AlertTriangle} />
        <StatCard title="Yawns" value={summary.totalYawns} icon={Eye} />
        <StatCard title="Drowsy warnings" value={summary.totalDrowsyWarnings} icon={Clock3} />
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Event trend</CardTitle>
          <CardDescription>Recent sessions plotted by alert and yawn counts.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Loading analytics…
            </div>
          ) : summary.chartData.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
              No monitoring sessions yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                    minTickGap={20}
                  />
                  <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted-foreground)" }} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-card)",
                      borderColor: "var(--color-border)",
                      borderRadius: "var(--radius-md)",
                      fontSize: 12,
                    }}
                    labelStyle={{ color: "var(--color-foreground)", fontWeight: 600 }}
                    itemStyle={{ color: "var(--color-foreground)" }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 12, color: "var(--color-muted-foreground)" }}
                    formatter={(value: string) => (value === "alerts" ? "Alerts" : "Yawns")}
                  />
                  <Line
                    type="monotone"
                    dataKey="alerts"
                    stroke="var(--color-alert)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="yawns"
                    stroke="var(--color-chart-secondary)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent sessions</CardTitle>
          <CardDescription>Latest session summaries from the backend.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Loading sessions…
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No sessions recorded yet.</div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-secondary/60">
                    <tr>
                      <th className="px-4 py-3 font-medium">Started</th>
                      <th className="px-4 py-3 font-medium">Duration</th>
                      <th className="px-4 py-3 font-medium">Alerts</th>
                      <th className="px-4 py-3 font-medium">Yawns</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((session) => (
                      <tr
                        key={session.id}
                        className="border-t border-border transition-colors hover:bg-secondary/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3">{formatDateTime(session.startedAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {formatDuration(session.summary.durationMs)}
                        </td>
                        <td className="px-4 py-3">{session.summary.totalAlerts}</td>
                        <td className="px-4 py-3">{session.summary.totalYawns}</td>
                        <td className="px-4 py-3">
                          <Badge variant={session.endedAt ? "secondary" : "warning"}>
                            {session.endedAt ? "Completed" : "Active"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: number;
  icon: typeof Activity;
}) {
  return (
    <Card className="transition-shadow duration-200 hover:shadow-md">
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 text-2xl font-semibold">{value}</p>
        </div>
        <div className="rounded-lg bg-primary/10 p-2 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </CardContent>
    </Card>
  );
}
