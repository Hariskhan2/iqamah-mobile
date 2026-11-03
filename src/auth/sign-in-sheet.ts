import { create } from 'zustand';
import { save } from '@/src/api/generated/bookmarks/bookmarks';
import { readBookmarks } from '@/src/saved/cache';
import { track } from '@/src/shared/analytics';
import { useSession } from './session';

type Sheet = {
  open: boolean;
  error: string | null;
  show: () => void;
  hide: () => void;
  setError: (error: string | null) => void;
};

export const useSignInSheet = create<Sheet>((set) => ({
  open: false,
  error: null,
  show: () => {
    set({ open: true, error: null });
    void track('signin_sheet');
  },
  hide: () => set({ open: false }),
  setError: (error) => set({ error }),
}));

export function promptSignIn(): void {
  if (useSession.getState().session) return;
  useSignInSheet.getState().show();
}

export async function mergeLocalBookmarks(): Promise<boolean> {
  const local = await readBookmarks();
  let ok = true;
  for (const row of local) {
    try {
      await save(row);
    } catch {
      ok = false;
    }
  }
  return ok;
}
