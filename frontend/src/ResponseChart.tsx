import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ResponsePoint } from "./api";
import { dateTime, shortDate } from "./format";

export default function ResponseChart({ points }: { points: ResponsePoint[] }) {
  const data = points.map((point) => ({ ...point, at: Date.parse(point.time) }));
  const midnights = data.filter((point) => new Date(point.at).getHours() === 0).map((point) => point.at);

  return (
    <figure className="chart" data-testid="response-chart">
      <figcaption>
        <span>Response time, last 7 days (hourly average)</span>
        <span className="legend">
          <span className="key page">Page</span>
          <span className="key api">API</span>
        </span>
      </figcaption>
      <ResponsiveContainer width="100%" height={190} initialDimension={{ width: 800, height: 190 }}>
        <LineChart data={data} margin={{ top: 8, right: 24, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis
            dataKey="at"
            type="number"
            domain={["dataMin", "dataMax"]}
            ticks={midnights}
            tickFormatter={shortDate}
            tickLine={false}
            axisLine={false}
          />
          <YAxis width={56} tickFormatter={(ms) => `${ms}\u00a0ms`} tickLine={false} axisLine={false} />
          <Tooltip
            labelFormatter={(at) => dateTime(new Date(Number(at)).toISOString())}
            formatter={(value) => `${value} ms`}
            contentStyle={{ background: "var(--panel)", border: "none", borderRadius: 10, boxShadow: "var(--shadow)" }}
          />
          <Line dataKey="page_ms" name="Page" stroke="var(--series-page)" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line
            dataKey="api_ms"
            name="API"
            stroke="var(--series-api)"
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
