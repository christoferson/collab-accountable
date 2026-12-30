import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import App from "./App";
import type { Status } from "./api";
import { percent } from "./format";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function status(current: "operational" | "down"): Status {
  return {
    services: [
      {
        id: "accountable",
        name: "Accountable",
        status: current,
        checked_at: "2026-01-02T12:00:00Z",
        uptime: 0.999,
        days: Array.from({ length: 90 }, (_, index) => ({
          date: new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10),
          state: index === 89 ? "degraded" : "operational",
          uptime: index === 89 ? 0.96 : 1,
          checks: 100,
          successful: index === 89 ? 96 : 100,
        })),
        response_times: [{ time: "2026-01-02T12:00:00Z", page_ms: 40, api_ms: 80 }],
      },
    ],
    incidents: [
      {
        id: 2,
        service_id: "accountable",
        service_name: "Accountable",
        started_at: "2026-01-02T12:00:00Z",
        ended_at: current === "down" ? null : "2026-01-02T12:05:00Z",
        duration_seconds: 300,
      },
    ],
  };
}

const reply = (body: Status) => ({ ok: true, json: async () => body });

test("shows the service, its status, 90 labelled bars, the chart and incidents", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(status("operational"))));
  render(<App />);

  expect((await screen.findByTestId("service-status")).textContent).toBe("Operational");
  expect(screen.getByRole("heading", { name: "Accountable" })).toBeTruthy();
  const bars = screen.getAllByTestId("day-bar");
  expect(bars).toHaveLength(90);
  fireEvent.mouseEnter(bars[89]);
  expect(screen.getByRole("tooltip").textContent).toContain("Degraded, 96.00% uptime, 96 of 100 checks");
  expect(screen.getByTestId("response-chart").textContent).toContain("last 7 days");
  expect(screen.getByTestId("incident").textContent).toContain("5 min");
});

test("picks up new results without a reload", async () => {
  const fetch = vi.fn().mockResolvedValue(reply(status("down")));
  fetch.mockResolvedValueOnce(reply(status("operational")));
  vi.stubGlobal("fetch", fetch);
  render(<App refreshMs={20} />);

  expect(await screen.findByText("Accountable is down")).toBeTruthy();
  expect(screen.getByTestId("incident").textContent).toContain("ongoing");
});

test("says when the status server cannot be reached", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  render(<App />);

  expect((await screen.findByRole("alert")).textContent).toContain("cannot be reached");
});

test("never rounds a failure up to 100 percent", () => {
  expect(percent(0.999999)).toBe("99.99%");
  expect(percent(null)).toBe("No data");
});
