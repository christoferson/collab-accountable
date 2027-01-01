import type { components } from './schema';
import { currentToken, sessionRefused } from './session';

export type Schemas = components['schemas'];

/** A failed request. A 422 carries a message per field, a 404 or 409 carries one message. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await currentToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  // The browser writes an upload's own Content-Type, which names the boundary between its parts.
  const upload = body instanceof FormData;
  if (body !== undefined && !upload) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : upload ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check that Accountable is running, then try again.');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data as T;
  if (response.status === 401) sessionRefused();

  if (response.status === 422 && data.errors) {
    throw new ApiError(422, 'Some fields need fixing.', data.errors);
  }
  throw new ApiError(response.status, data.message ?? 'Something went wrong. Try again.');
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};
