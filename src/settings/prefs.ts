import { create } from 'zustand';

export const methods = ['karachi', 'singapore', 'moonsighting', 'mwl', 'isna', 'egyptian', 'umm_al_qura'] as const;
export type MethodId = (typeof methods)[number];

export type Adjustments = {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
};

type Prefs = {
  unit: 'km' | 'mi';
  clock: '12' | '24';
  method: MethodId | null;
  asr: 'standard' | 'hanafi' | null;
  highLat: 'middle_of_night' | 'seventh' | 'twilight_angle' | null;
  adjustments: Adjustments;
  digits: 'western' | 'arabic_indic';
  hijriOffset: number;
  haptics: boolean;
  theme: 'system' | 'light' | 'dark';
  setUnit: (unit: 'km' | 'mi') => void;
  setClock: (clock: '12' | '24') => void;
  setMethod: (method: MethodId) => void;
  setAsr: (asr: 'standard' | 'hanafi') => void;
  setHighLat: (highLat: Prefs['highLat']) => void;
  bumpAdjustment: (key: keyof Adjustments, delta: number) => void;
  setDigits: (digits: 'western' | 'arabic_indic') => void;
  setHijriOffset: (hijriOffset: number) => void;
  setHaptics: (haptics: boolean) => void;
  setTheme: (theme: 'system' | 'light' | 'dark') => void;
};

export const usePrefsStore = create<Prefs>((set) => ({
  unit: 'km',
  clock: '24',
  method: null,
  asr: null,
  highLat: null,
  adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  digits: 'western',
  hijriOffset: 0,
  haptics: true,
  theme: 'system',
  setUnit: (unit) => set({ unit }),
  setClock: (clock) => set({ clock }),
  setMethod: (method) => set({ method }),
  setAsr: (asr) => set({ asr }),
  setHighLat: (highLat) => set({ highLat }),
  bumpAdjustment: (key, delta) =>
    set((state) => ({ adjustments: { ...state.adjustments, [key]: state.adjustments[key] + delta } })),
  setDigits: (digits) => set({ digits }),
  setHijriOffset: (hijriOffset) => set({ hijriOffset: Math.max(-2, Math.min(2, hijriOffset)) }),
  setHaptics: (haptics) => set({ haptics }),
  setTheme: (theme) => set({ theme }),
}));
