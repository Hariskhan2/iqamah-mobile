import { useRef } from 'react';
import { create } from 'zustand';
import { tabBar } from '@/src/shared/theme/motion';

type Reason = 'signin' | 'report' | 'keyboard' | 'scroll' | 'settings';

const reasons = new Set<Reason>();

export const useTabBarHidden = create<{ hidden: boolean }>(() => ({ hidden: false }));

export function setTabBarHidden(reason: Reason, hidden: boolean): void {
  if (hidden) reasons.add(reason);
  else reasons.delete(reason);
  useTabBarHidden.setState({ hidden: reasons.size > 0 });
}

export function useTabBarScroll() {
  const last = useRef(0);
  return (offset: number) => {
    if (offset <= 0) {
      last.current = 0;
      setTabBarHidden('scroll', false);
      return;
    }
    const delta = offset - last.current;
    if (Math.abs(delta) < tabBar.deadZone) return;
    last.current = offset;
    setTabBarHidden('scroll', delta > 0);
  };
}
