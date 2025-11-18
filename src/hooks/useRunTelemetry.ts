import { useQuery } from "@tanstack/react-query";
import useAuthStore from "../state/useAuthStore";

export type RunTelemetry = {
  id: string;
  status: "passed" | "running";
  steps: unknown[];
  metrics: Record<string, unknown>;
  tokens: Record<string, unknown>;
  planCount: number;
  filesCount: number;
};

type Options = {
  enabled?: boolean;
  refetchMs?: number; // polling periódus, amíg nem "passed"
  baseUrl?: string;   // pl. "http://localhost:8000"
};

export function useRunTelemetry(runId: string | null, opts: Options = {}) {
  const token = useAuthStore((s) => s.token);
  const baseUrl = opts.baseUrl ?? "http://localhost:8000";

  return useQuery<RunTelemetry>({
    queryKey: ["runs", "telemetry", runId],
    enabled: !!runId && (!!token) && (opts.enabled ?? true),
    queryFn: async () => {
      const res = await fetch(`${baseUrl}/runs/${runId}/telemetry`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        let detail = "";
        try {
          const j = await res.json();
          detail = j?.detail ? ` (${j.detail})` : "";
        } catch { /* empty */ }
        throw new Error(`Telemetry fetch failed: HTTP ${res.status}${detail}`);
      }
      return res.json();
    },
    // poll until passed
    refetchInterval: (data) =>
      (((data as unknown) as RunTelemetry | undefined)?.status === "passed") ? false : (opts.refetchMs ?? 1500),
    refetchOnWindowFocus: false,
  });
}
