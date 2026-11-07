import BottomSheet, { BottomSheetFlashList, type BottomSheetProps } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { spring } from '@/src/shared/theme/motion';
import { useColors } from '@/src/shared/theme/useColors';
import { useSheetBottomInset } from '@/src/shared/ui/screenInsets';

type Props = {
  children: ReactNode;
  onChange?: BottomSheetProps['onChange'];
};

export function Sheet({ children, onChange }: Props) {
  const palette = useColors();
  const bottomInset = useSheetBottomInset();
  const snaps = useMemo(() => [120, '50%', '100%'], []);
  return (
    <BottomSheet
      snapPoints={snaps}
      animationConfigs={spring.default}
      bottomInset={bottomInset}
      backgroundStyle={{ backgroundColor: palette.sand, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
      handleIndicatorStyle={{ backgroundColor: palette.muted }}
      onChange={onChange}
    >
      {children}
    </BottomSheet>
  );
}

export const SheetList = BottomSheetFlashList;
