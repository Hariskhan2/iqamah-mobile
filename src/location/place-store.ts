import { create } from 'zustand';

export type Place = {
  lat: number;
  lng: number;
  label: string;
};

type PlaceState = {
  place: Place | null;
  setPlace: (place: Place) => void;
};

export const usePlaceStore = create<PlaceState>((set) => ({
  place: null,
  setPlace: (place) => set({ place }),
}));
