import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { openApp, organizationRow } from '../../test/recordFixtures';
import { user } from '../../test/user';

afterEach(() => vi.unstubAllGlobals());

const signInButton = () => screen.getByRole('button', { name: 'Sign in' });

async function fillIn(email: string, password = 'anything') {
  await user().type(await screen.findByLabelText('Email'), email);
  await user().type(screen.getByLabelText('Password'), password);
}

/** The app with nobody signed in, using the test sign-in. */
function mockSignedOut(handlers: Record<string, unknown> = {}) {
  const calls = mockApi({ 'POST /test/sign-in': { token: 'a-token' }, ...handlers });
  localStorage.clear();
  return calls;
}

describe('signed out', () => {
  it.each(['/', '/deals/9', '/pipeline', '/nowhere'])('shows the sign-in screen at %s', async (path) => {
    const calls = mockSignedOut();
    openApp(path);

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(calls).toEqual([]);
  });

  it('opens the address that was asked for after signing in', async () => {
    const calls = mockSignedOut({ 'GET /organizations': [organizationRow(1, 'Acme')] });
    const router = openApp('/organizations');
    await fillIn('dana@example.com');

    await user().click(signInButton());

    expect(await screen.findByRole('link', { name: 'Acme' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/organizations');
    expect(calls[0]).toMatchObject({ path: '/test/sign-in', body: { email: 'dana@example.com' } });
  });

  it('says so when the email or password is wrong', async () => {
    mockSignedOut({ 'POST /test/sign-in': { status: 422, body: { errors: { email: 'No.' } } } });
    openApp('/');
    await fillIn('eve@example.com');

    await user().click(signInButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is wrong.');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(signInButton()).toBeEnabled();
  });

  it('can not be pressed again while it waits', async () => {
    mockSignedOut();
    const answered = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation((url, init) =>
      init?.method === 'POST' ? new Promise(() => {}) : answered(url, init),
    );
    openApp('/');
    await fillIn('dana@example.com');

    await user().click(signInButton());

    expect(signInButton()).toBeDisabled();
  });
});

describe('signed in', () => {
  it('shows the sign-in screen as soon as a request is refused', async () => {
    mockApi({ 'GET /organizations': { status: 401, body: { message: 'Sign in to continue.' } } });
    openApp('/organizations');

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('forgets the records on sign out, so the next person never sees them', async () => {
    let name = 'Acme';
    mockApi({ 'GET /organizations': () => [organizationRow(1, name)], 'POST /test/sign-in': { token: 'b' } });
    openApp('/organizations');
    await screen.findByRole('link', { name: 'Acme' });
    await user().click(screen.getByRole('button', { name: 'Account of Dana Lee' }));

    await user().click(screen.getByRole('button', { name: 'Sign out' }));
    name = 'Borealis';
    await fillIn('sam@example.com');
    await user().click(signInButton());

    expect(screen.queryByRole('link', { name: 'Acme' })).toBeNull();
    expect(await screen.findByRole('link', { name: 'Borealis' })).toBeInTheDocument();
  });
});

describe('starting', () => {
  it('says why it could not start, and tries again', async () => {
    let attempts = 0;
    mockSignedOut({
      'GET /config': () =>
        ++attempts === 1
          ? { status: 500, body: { message: 'Server broke.' } }
          : { supabase_url: '', supabase_publishable_key: '', test_sign_in: true },
    });
    openApp('/');
    await screen.findByText('Server broke.');

    await user().click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('says so when the Supabase settings are missing', async () => {
    mockSignedOut({ 'GET /config': { supabase_url: '', supabase_publishable_key: '', test_sign_in: false } });
    openApp('/');

    expect(await screen.findByText(/Sign-in isn't set up/)).toBeInTheDocument();
  });
});

describe('with Supabase', () => {
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const session = {
    access_token: 'supabase-token',
    refresh_token: 'refresh',
    token_type: 'bearer',
    expires_in: 3600,
    user: { id: 'u1', email: 'pat@example.com', aud: 'authenticated' },
  };

  /** The backend and the Supabase project, with `signIn` as the answer to an email and password. */
  function stubServers(signIn: () => Promise<Response>) {
    const answers: Record<string, unknown> = {
      '/api/config': { supabase_url: 'https://project.supabase.invalid', supabase_publishable_key: 'key' },
      '/api/me': { name: 'Pat Doe', email: 'pat@example.com', initials: 'PD' },
      '/api/organizations': [],
    };
    const fetchStub = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/auth/v1/token')) return signIn();
      if (url.includes('/auth/v1/logout')) return new Response(null, { status: 204 });
      return json(200, answers[url]);
    });
    vi.stubGlobal('fetch', fetchStub);
    return fetchStub;
  }

  const authorization = (fetchStub: ReturnType<typeof stubServers>, url: string) =>
    (fetchStub.mock.calls.find(([input]) => input === url)?.[1]?.headers as Record<string, string>).Authorization;

  it('signs in, sends its token, and signs out again', async () => {
    const fetchStub = stubServers(async () => json(200, session));
    openApp('/organizations');
    await fillIn('pat@example.com');
    await user().click(signInButton());
    await screen.findByRole('button', { name: 'Account of Pat Doe' });
    expect(authorization(fetchStub, '/api/me')).toBe('Bearer supabase-token');

    await user().click(screen.getByRole('button', { name: 'Account of Pat Doe' }));
    await user().click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    await waitFor(() => expect(Object.keys(localStorage)).toEqual([]));
  });

  it('says so when the password is wrong', async () => {
    stubServers(async () => json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login' }));
    openApp('/');
    await fillIn('pat@example.com');

    await user().click(signInButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is wrong.');
  });

  it('says so when Supabase can not be reached, and offers to try again', async () => {
    let attempts = 0;
    stubServers(async () => {
      if (++attempts === 1) throw new TypeError('Failed to fetch');
      return json(200, session);
    });
    openApp('/');
    await fillIn('pat@example.com');
    await user().click(signInButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service.');

    await user().click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Account of Pat Doe' })).toBeInTheDocument();
  });
});

describe('when Supabase fails while renewing an expired session', () => {
  afterEach(() => vi.useRealTimers());

  const stored = 'sb-project-auth-token';

  /** A browser whose saved session has run out, and a Supabase that answers 503 until it recovers. */
  function expiredSession() {
    const renewed = {
      access_token: 'new-token',
      refresh_token: 'refresh-2',
      token_type: 'bearer',
      expires_in: 3600,
      user: { id: 'u1', email: 'pat@example.com', aud: 'authenticated' },
    };
    const supabase = { down: true };
    const answers: Record<string, unknown> = {
      '/api/config': { supabase_url: 'https://project.supabase.invalid', supabase_publishable_key: 'key' },
      '/api/me': { name: 'Pat Doe', email: 'pat@example.com', initials: 'PD' },
      '/api/organizations': [],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (input, init) => {
        const url = String(input);
        if (url.includes('/auth/v1/token')) {
          return new Response(JSON.stringify(renewed), { status: supabase.down ? 503 : 200 });
        }
        if (url.includes('/auth/v1/logout')) return new Response(null, { status: 204 });
        const signedIn = new Headers(init?.headers).has('Authorization') || url === '/api/config';
        return new Response(JSON.stringify(answers[url]), { status: signedIn ? 200 : 401 });
      }),
    );
    localStorage.clear();
    localStorage.setItem(stored, JSON.stringify({ ...renewed, access_token: 'old', expires_at: 1 }));
    return supabase;
  }

  it('keeps the person signed in, and opens the app once Supabase is back', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const supabase = expiredSession();
    openApp('/organizations');

    // Long enough for the sign-in library to give up trying.
    await vi.advanceTimersByTimeAsync(60_000);

    expect(await screen.findByText(/Could not reach the sign-in service/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull();
    expect(localStorage.getItem(stored)).not.toBeNull();

    supabase.down = false;
    // The library waits a while after a failure before it asks again.
    await vi.advanceTimersByTimeAsync(60_000);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Account of Pat Doe' })).toBeInTheDocument();
  });
});
