import { create } from 'zustand';

export const useSavedCount = create<{ count: number; setCount: (count: number) => void }>((set) => ({
  count: 0,
  setCount: (count) => set({ count }),
}));
