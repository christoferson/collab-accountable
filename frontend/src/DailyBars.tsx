import { useState, type KeyboardEvent } from "react";
import type { Day } from "./api";
import { LABELS, percent, shortDate } from "./format";

function describe(day: Day): string {
  const detail = day.checks ? `${percent(day.uptime)} uptime, ${day.successful} of ${day.checks} checks` : "no checks made";
  return `${shortDate(day.date)}: ${LABELS[day.state]}, ${detail}`;
}

export default function DailyBars({ name, days }: { name: string; days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [tabStop, setTabStop] = useState(days.length - 1);

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, (active ?? tabStop) + step));
    (event.currentTarget.children[next] as HTMLElement).focus();
  }

  const share = active === null ? 0 : active / Math.max(1, days.length - 1);
  return (
    <div className="bars-wrap" onMouseLeave={() => setActive(null)}>
      <div className="bars" role="group" aria-label={`Daily uptime of ${name}, last 90 days`} onKeyDown={move}>
        {days.map((day, index) => (
          <span
            key={day.date}
            className={`bar ${day.state}`}
            data-testid="day-bar"
            data-state={day.state}
            role="img"
            aria-label={describe(day)}
            tabIndex={index === tabStop ? 0 : -1}
            onMouseEnter={() => setActive(index)}
            onFocus={() => {
              setActive(index);
              setTabStop(index);
            }}
            onBlur={() => setActive(null)}
          />
        ))}
      </div>
      {active !== null && (
        <div className="tooltip" role="tooltip" style={{ left: `${share * 100}%`, transform: `translateX(-${share * 100}%)` }}>
          {describe(days[active])}
        </div>
      )}
      <div className="bars-scale">
        <span>90 days ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}
