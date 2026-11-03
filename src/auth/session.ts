import { create } from 'zustand';
import { writeSession } from '@/src/saved/cache';
import { track } from '@/src/shared/analytics';

export type Session = {
  accessToken: string;
  refreshToken: string;
  role: string;
};

type SessionState = {
  session: Session | null;
  setSession: (session: Session) => void;
  clear: () => void;
};

export const useSession = create<SessionState>((set) => ({
  session: null,
  setSession: (session) => {
    set({ session });
    void writeSession(session);
    void track('signin_success');
  },
  clear: () => {
    set({ session: null });
    void writeSession(null);
  },
}));

export function readTokens(value: unknown): Session {
  const record = value as { accessToken?: string; refreshToken?: string; role?: string; data?: Session };
  const source = record.accessToken ? record : record.data;
  if (!source?.accessToken || !source.refreshToken) throw new Error('Sign-in did not return tokens');
  return { accessToken: source.accessToken, refreshToken: source.refreshToken, role: source.role ?? 'user' };
}
