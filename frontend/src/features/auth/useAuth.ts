import { createContext, useContext } from 'react';
import type { Schemas } from '../../api/client';

export interface Auth {
  me: { name: string; email: string; initials: string };
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<Auth | null>(null);

export type BrowserConfig = Schemas['BrowserConfig'];

/** The signed-in person. Only for screens behind the sign-in gate. */
export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs the sign-in gate around it.');
  return auth;
}
