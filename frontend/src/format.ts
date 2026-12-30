export const LABELS = { operational: "Operational", degraded: "Degraded", down: "Down", no_data: "No data" };

/** Rounds down, so a day with any failure never reads 100%. */
export function percent(uptime: number | null): string {
  return uptime === null ? "No data" : `${(Math.floor(uptime * 10000 + 1e-7) / 100).toFixed(2)}%`;
}

export function duration(seconds: number): string {
  if (seconds < 60) return "Under 1 min";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function shortDate(value: number | string): string {
  // A bare date is read as local time, so it does not move to the day before.
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
