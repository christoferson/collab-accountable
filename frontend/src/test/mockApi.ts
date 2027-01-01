import { vi } from 'vitest';

type Handler = (body: unknown, url: string) => { status?: number; body?: unknown } | unknown;

/** What the sign-in gate and the shell ask for on every screen, answered for someone already signed in. */
const signedIn: Record<string, unknown> = {
  'GET /config': { supabase_url: '', supabase_publishable_key: '', test_sign_in: true },
  'GET /me': { name: 'Dana Lee', email: 'dana@example.com', initials: 'DL' },
  'GET /settings': { company_name: null, cold_after_days: 21, changed_by: null, changed_at: null },
};

/** An upload is kept as it was sent. */
function sentBody(sent: unknown): unknown {
  if (sent instanceof FormData) return sent;
  return sent ? JSON.parse(sent as string) : undefined;
}

/**
 * Replaces fetch with fixed answers, keyed by "METHOD /path". Returns the calls made, so a test can check them.
 * The sign-in gate's own requests are answered without being listed, and left out of the calls.
 */
export function mockApi(handlers: Record<string, Handler | unknown>) {
  localStorage.setItem('accountable-test-token', 'a-token');
  const calls: { method: string; path: string; body: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      const path = url.replace(/^\/api/, '');
      const body = sentBody(init?.body);
      const key = `${method} ${path}`;
      if (handlers[key] === undefined && signedIn[key] !== undefined)
        return { status: 200, ok: true, json: async () => signedIn[key] };
      calls.push({ method, path, body });
      const handler = handlers[key];
      if (handler === undefined)
        return { status: 404, ok: false, json: async () => ({ message: `No mock for ${method} ${path}` }) };
      const result = typeof handler === 'function' ? (handler as Handler)(body, path) : handler;
      const isResponse =
        typeof result === 'object' && result !== null && typeof (result as { status?: unknown }).status === 'number';
      const status = isResponse ? ((result as { status?: number }).status ?? 200) : 200;
      const payload = isResponse ? (result as { body?: unknown }).body : result;
      return { status, ok: status >= 200 && status < 300, json: async () => payload ?? {} };
    }),
  );
  return calls;
}
