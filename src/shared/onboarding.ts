import { create } from 'zustand';

type Onboarding = {
  seen: boolean | null;
  setSeen: (seen: boolean) => void;
};

export const useOnboarding = create<Onboarding>((set) => ({
  seen: null,
  setSeen: (seen) => set({ seen }),
}));
