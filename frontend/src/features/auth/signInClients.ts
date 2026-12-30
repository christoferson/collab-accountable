import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js';
import { api, ApiError } from '../../api/client';

export interface SignInClient {
  /** The token to send with each request, or null when nobody is signed in. */
  token: () => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

/** Why signing in failed, in words for the sign-in screen. */
export class SignInFailed extends Error {
  constructor(
    message: string,
    /** True when the service could not be reached, so the same details are worth sending again. */
    readonly canRetry = false,
  ) {
    super(message);
    this.name = 'SignInFailed';
  }
}

const WRONG = 'Email or password is wrong.';
const UNREACHABLE = 'Could not reach the sign-in service. Check your connection, then try again.';

export function supabaseSignIn(url: string, publishableKey: string): SignInClient {
  const { auth } = createClient(url, publishableKey);
  return {
    token: async () => {
      const { data, error } = await auth.getSession();
      // The person is still signed in. A request sent with no token would be refused, and a refusal signs them out.
      if (error && isAuthRetryableFetchError(error)) throw new ApiError(0, UNREACHABLE);
      return data.session?.access_token ?? null;
    },
    signIn: async (email, password) => {
      const { error } = await auth.signInWithPassword({ email, password });
      if (!error) return;
      if (isAuthRetryableFetchError(error)) throw new SignInFailed(UNREACHABLE, true);
      if (error.code === 'invalid_credentials') throw new SignInFailed(WRONG);
      throw new SignInFailed('Could not sign in. Wait a moment, then try again.', true);
    },
    // `local` ends this browser's session and leaves the person's other computers signed in.
    signOut: async () => {
      await auth.signOut({ scope: 'local' });
    },
  };
}

const TEST_TOKEN_KEY = 'accountable-test-token';

/** Sign-in for development and tests: a made-up teammate, whose password is not checked. */
export function testSignIn(): SignInClient {
  return {
    token: async () => localStorage.getItem(TEST_TOKEN_KEY),
    signIn: async (email) => {
      try {
        const { token } = await api.post<{ token: string }>('/test/sign-in', { email });
        localStorage.setItem(TEST_TOKEN_KEY, token);
      } catch (error) {
        const unknownPerson = error instanceof ApiError && error.status === 422;
        throw new SignInFailed(unknownPerson ? WRONG : UNREACHABLE, !unknownPerson);
      }
    },
    signOut: async () => localStorage.removeItem(TEST_TOKEN_KEY),
  };
}
