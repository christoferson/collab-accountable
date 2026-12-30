import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, type Schemas } from '../../api/client';
import { connectSession } from '../../api/session';
import { ErrorState, LoadingState } from '../../components/States';
import { SignInPage } from './SignInPage';
import { supabaseSignIn, testSignIn, type SignInClient } from './signInClients';
import { AuthContext, type Auth, type BrowserConfig } from './useAuth';

type State =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'signedOut' }
  | { status: 'signedIn'; me: Auth['me'] };

function createSignInClient(config: BrowserConfig): SignInClient {
  if (config.test_sign_in) return testSignIn();
  if (!config.supabase_url || !config.supabase_publishable_key) {
    throw new ApiError(0, "Sign-in isn't set up. Add the Supabase settings, then start Accountable again.");
  }
  return supabaseSignIn(config.supabase_url, config.supabase_publishable_key);
}

const fetchMe = () => api.get<Schemas['Me']>('/me');

/**
 * Shows the app to someone who is signed in, and the sign-in screen to anyone else, at whatever address they
 * asked for. Nothing else is loaded until the backend has said who they are.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const client = useRef<SignInClient | null>(null);
  const [state, setState] = useState<State>({ status: 'loading' });

  const signOut = useCallback(async () => {
    setState({ status: 'signedOut' });
    // The next person to sign in on this browser must not be shown these records.
    queryClient.clear();
    await client.current?.signOut();
  }, [queryClient]);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      if (!client.current) {
        const created = createSignInClient(await api.get<BrowserConfig>('/config'));
        client.current = created;
        connectSession(created.token, () => void signOut());
      }
      const token = await client.current.token();
      setState(token ? { status: 'signedIn', me: await fetchMe() } : { status: 'signedOut' });
    } catch (error) {
      // A refused token has already signed the person out.
      if (error instanceof ApiError && error.status === 401) return;
      const message = error instanceof ApiError ? error.message : 'Could not start Accountable.';
      setState({ status: 'failed', message });
    }
  }, [signOut]);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void load();
  }, [load]);

  async function signIn(email: string, password: string) {
    await client.current!.signIn(email, password);
    setState({ status: 'signedIn', me: await fetchMe() });
  }

  if (state.status === 'loading') return <LoadingState label="Starting Accountable" />;
  if (state.status === 'failed') return <ErrorState message={state.message} onRetry={() => void load()} />;
  if (state.status === 'signedOut') return <SignInPage onSignIn={signIn} />;
  return <AuthContext value={{ me: state.me, signOut }}>{children}</AuthContext>;
}
