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

export const tabBar = {
  height: 68,
  radius: 24,
  margin: 12,
  pillWidth: 56,
  pillHeight: 32,
  pillRadius: 16,
  stretch: 1.15,
  iconBounce: 1.18,
  retapBounce: 1.1,
  lift: 2,
  press: 0.92,
  badgeOvershoot: 1.2,
  travel: 12,
  deadZone: 4,
  contentFade: 150,
  pinScale: 1.25,
  cardPress: 0.98,
  welcomeTravel: 12,
} as const;
