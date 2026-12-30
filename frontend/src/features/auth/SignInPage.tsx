import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { Field, inputClass } from '../../components/RecordDialog';
import { buttonClass } from '../../components/States';
import { SignInFailed } from './signInClients';

export function SignInPage({ onSignIn }: { onSignIn: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [failure, setFailure] = useState<SignInFailed | null>(null);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (waiting) return;
    setWaiting(true);
    setFailure(null);
    try {
      await onSignIn(email.trim(), password);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not sign in. Try again.';
      setFailure(error instanceof SignInFailed ? error : new SignInFailed(message, true));
      setWaiting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-[min(400px,100%)] rounded-panel bg-panel p-8 shadow-panel">
        <div className="flex items-center gap-3">
          <div
            className="grid size-10 place-items-center rounded-xl bg-sea-green text-xl font-bold text-midnight"
            aria-hidden
          >
            A
          </div>
          <h1 className="text-[26px] font-bold tracking-tight">Accountable</h1>
        </div>
        <p className="mt-2 font-serif text-base italic text-ink-2">Your sales at a glance.</p>
        <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 flex flex-col gap-4">
          <Field label="Email" htmlFor="sign-in-email">
            <input
              id="sign-in-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Password" htmlFor="sign-in-password">
            <input
              id="sign-in-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </Field>
          {failure && (
            <div role="alert" className="flex flex-wrap items-center gap-3">
              <p className="font-semibold text-danger-text">{failure.message}</p>
              {failure.canRetry && (
                <button type="button" onClick={() => void submit()} className={buttonClass('secondary')}>
                  Try again
                </button>
              )}
            </div>
          )}
          <button type="submit" disabled={waiting} className={`mt-2 ${buttonClass('primary')}`}>
            Sign in
          </button>
        </form>
      </div>
    </main>
  );
}
