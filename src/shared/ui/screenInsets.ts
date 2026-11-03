import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBar } from '@/src/shared/theme/motion';

export const TAB_BAR_CLEARANCE = tabBar.height + tabBar.margin;

export function useTabScreenInsets() {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: insets.top + 12,
    paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
  };
}

export function useSheetBottomInset() {
  const insets = useSafeAreaInsets();
  return insets.bottom + TAB_BAR_CLEARANCE;
}
