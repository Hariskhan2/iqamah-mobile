import { Easing } from 'react-native-reanimated';

export const duration = {
  instant: 100,
  fast: 180,
  base: 250,
  slow: 350,
  shimmer: 1200,
  stagger: 40,
  pulse: 2000,
} as const;

export const easing = {
  out: Easing.out(Easing.cubic),
  in: Easing.in(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
} as const;

export const spring = {
  default: { damping: 20, stiffness: 220, mass: 1 },
  soft: { damping: 24, stiffness: 160, mass: 1 },
} as const;
