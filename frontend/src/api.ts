import { useEffect, useState } from "react";

export type DayState = "operational" | "degraded" | "down" | "no_data";
export type Day = { date: string; state: DayState; uptime: number | null; checks: number; successful: number };
export type ResponsePoint = { time: string; page_ms: number | null; api_ms: number | null };
export type Service = {
  id: string;
  name: string;
  status: "operational" | "down" | "no_data";
  checked_at: string | null;
  uptime: number | null;
  days: Day[];
  response_times: ResponsePoint[];
};
export type Incident = {
  id: number;
  service_id: string;
  service_name: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
};
export type Status = { services: Service[]; incidents: Incident[] };

export const REFRESH_MS = Number(import.meta.env.VITE_REFRESH_MS ?? 30_000);

/** Loads the status now and again every `refreshMs`, keeping the last results if a load fails. */
export function useStatus(refreshMs: number = REFRESH_MS) {
  const [data, setData] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    async function load() {
      try {
        const response = await fetch("/api/status", { signal: AbortSignal.timeout(20_000) });
        if (!response.ok) throw new Error(`Status request failed with ${response.status}`);
        const next: Status = await response.json();
        if (stopped) return;
        setData(next);
        setFailed(false);
      } catch (error) {
        if (stopped) return;
        console.error(error);
        setFailed(true);
      }
      timer = setTimeout(load, refreshMs);
    }
    void load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [refreshMs]);

  return { data, failed };
}
