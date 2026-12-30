import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './client';
import { connectSession } from './session';

function respond(status: number, body?: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ status, ok: status >= 200 && status < 300, json: async () => body ?? {} }),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('returns the JSON of a good response and sends JSON bodies', async () => {
    respond(200, { id: 1 });

    expect(await api.post('/organizations', { name: 'A' })).toEqual({ id: 1 });
    expect(fetch).toHaveBeenCalledWith(
      '/api/organizations',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'A' }) }),
    );
  });

  it('returns nothing for a delete', async () => {
    respond(204);

    await expect(api.delete('/deals/1')).resolves.toBeUndefined();
  });

  it('turns a 422 into a message per field', async () => {
    respond(422, { errors: { name: 'This is required.' } });

    const error = await api.post('/organizations', {}).catch((e: ApiError) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
    expect((error as ApiError).fieldErrors).toEqual({ name: 'This is required.' });
  });

  it('turns a 404 or 409 into its message', async () => {
    respond(409, { message: 'Stage changes are recorded automatically.' });

    const error = (await api.delete('/activities/1').catch((e: ApiError) => e)) as ApiError;

    expect(error.status).toBe(409);
    expect(error.message).toBe('Stage changes are recorded automatically.');
  });

  it('says so when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));

    const error = (await api.get('/deals').catch((e: ApiError) => e)) as ApiError;

    expect(error.status).toBe(0);
    expect(error.message).toMatch(/could not reach the server/i);
  });
});

describe('api client and the signed-in person', () => {
  afterEach(() =>
    connectSession(
      async () => null,
      () => {},
    ),
  );

  const sentHeaders = () => vi.mocked(fetch).mock.calls[0][1]?.headers;

  it('sends the token with each request', async () => {
    respond(200, []);
    connectSession(
      async () => 'a-token',
      () => {},
    );

    await api.get('/deals');

    expect(sentHeaders()).toEqual({ Authorization: 'Bearer a-token' });
  });

  it('sends none when nobody is signed in', async () => {
    respond(200, []);

    await api.get('/deals');

    expect(sentHeaders()).toEqual({});
  });

  it('says when the backend refuses the token, and only then', async () => {
    const refused = vi.fn();
    connectSession(async () => 'old', refused);
    respond(404, { message: 'Gone.' });
    await expect(api.get('/deals/1')).rejects.toThrow('Gone.');
    expect(refused).not.toHaveBeenCalled();
    respond(401, { message: 'Sign in to continue.' });

    await expect(api.get('/deals')).rejects.toThrow('Sign in to continue.');

    expect(refused).toHaveBeenCalledOnce();
  });
});
