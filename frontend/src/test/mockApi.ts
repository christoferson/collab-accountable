import { vi } from 'vitest';

type Handler = (body: unknown, url: string) => { status?: number; body?: unknown } | unknown;

/** Replaces fetch with fixed answers, keyed by "METHOD /path". Returns the calls made, so a test can check them. */
export function mockApi(handlers: Record<string, Handler | unknown>) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      const path = url.replace(/^\/api/, '');
      const body = init?.body ? JSON.parse(init.body as string) : undefined;
      calls.push({ method, path, body });
      const handler = handlers[`${method} ${path}`];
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
