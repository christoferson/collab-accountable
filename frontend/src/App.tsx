import { useStatus, type Incident, type Service } from "./api";
import DailyBars from "./DailyBars";
import { LABELS, dateTime, duration, percent } from "./format";
import ResponseChart from "./ResponseChart";

function summary(services: Service[]): { state: Service["status"]; text: string } {
  const down = services.filter((service) => service.status === "down");
  if (down.length) return { state: "down", text: `${down.map((service) => service.name).join(", ")} is down` };
  if (services.length && services.every((service) => service.status === "operational"))
    return { state: "operational", text: "All services are operational" };
  return { state: "no_data", text: "Waiting for recent checks" };
}

function ServiceCard({ service }: { service: Service }) {
  return (
    <section className="panel" data-testid={`service-${service.id}`}>
      <header className="service-head">
        <h2>{service.name}</h2>
        <span className={`pill ${service.status}`} data-testid="service-status">
          {LABELS[service.status]}
        </span>
      </header>
      <p className="meta">
        <span className="number">{percent(service.uptime)}</span> uptime over 90 days
        {service.checked_at && <> · last checked {dateTime(service.checked_at)}</>}
      </p>
      <DailyBars name={service.name} days={service.days} />
      <ul className="legend bar-legend">
        {(["operational", "degraded", "down", "no_data"] as const).map((state) => (
          <li key={state} className={`key ${state}`}>
            {LABELS[state]}
          </li>
        ))}
      </ul>
      <ResponseChart points={service.response_times} />
    </section>
  );
}

function Incidents({ incidents }: { incidents: Incident[] }) {
  return (
    <section className="panel">
      <h2>Incidents</h2>
      {incidents.length === 0 ? (
        <p className="meta">No incidents recorded.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Started</th>
                <th>Ended</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((incident) => (
                <tr key={incident.id} data-testid="incident">
                  <td>{incident.service_name}</td>
                  <td className="number">{dateTime(incident.started_at)}</td>
                  <td className="number">
                    {incident.ended_at ? dateTime(incident.ended_at) : <span className="pill down">ongoing</span>}
                  </td>
                  <td className="number">{duration(incident.duration_seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function App({ refreshMs }: { refreshMs?: number }) {
  const { data, failed } = useStatus(refreshMs);
  const overall = data && summary(data.services);

  return (
    <main>
      <header className="title">
        <h1>Accountable Status</h1>
        <p className="tagline">How the Accountable apps are doing</p>
      </header>
      {failed && (
        <p className="alert" role="alert">
          The status server cannot be reached.{data && " These are the last results received."}
        </p>
      )}
      {!data && !failed && <p className="meta">Loading status</p>}
      {data && overall && (
        <>
          <p className={`summary ${overall.state}`} data-testid="summary">
            {overall.text}
          </p>
          {data.services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
          <Incidents incidents={data.incidents} />
        </>
      )}
    </main>
  );
}
