import { useEffect, useState } from 'react';
import type { components } from './api/schema';

type Health = components['schemas']['Health'];
type Connection = 'checking' | 'connected' | 'unavailable';

export default function App() {
  const [connection, setConnection] = useState<Connection>('checking');

  useEffect(() => {
    fetch('/api/health')
      .then((response) => (response.ok ? (response.json() as Promise<Health>) : Promise.reject(new Error('not ok'))))
      .then((health) => setConnection(health.status === 'ok' ? 'connected' : 'unavailable'))
      .catch(() => setConnection('unavailable'));
  }, []);

  return (
    <main className="grid min-h-screen place-items-center p-8">
      <section className="w-full max-w-md rounded-panel bg-white p-8 shadow-panel">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-sea-green text-xl font-bold text-midnight">A</div>
          <h1 className="text-2xl font-bold tracking-tight">Accountable</h1>
        </div>
        <p className="mt-2 font-serif text-lg italic text-ink-2">Your sales at a glance.</p>
        <p
          className={`mt-6 font-mono text-sm ${connection === 'unavailable' ? 'font-semibold text-raspberry' : 'text-ink-2'}`}
          role="status"
        >
          {connection === 'checking' && 'Checking the backend'}
          {connection === 'connected' && 'Backend connected'}
          {connection === 'unavailable' && 'Backend not reachable'}
        </p>
      </section>
    </main>
  );
}
