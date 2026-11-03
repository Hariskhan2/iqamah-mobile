import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TAB_BAR_CLEARANCE = 88;

export function useTabScreenInsets() {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: insets.top + 12,
    paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
  };
}

export function useSheetBottomInset() {
  const insets = useSafeAreaInsets();
  return insets.bottom + 76;
}
