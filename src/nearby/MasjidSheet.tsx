import BottomSheet, { BottomSheetFlashList } from '@gorhom/bottom-sheet';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { colors } from '@/src/shared/theme/tokens';
import { AppText } from '@/src/shared/ui/AppText';
import { MasjidCard } from './MasjidCard';

type Props = {
  masjids: NearbyMasjidDto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function MasjidSheet({ masjids, selectedId, onSelect }: Props) {
  const { t } = useTranslation();
  const snaps = useMemo(() => ['20%', '45%', '90%'], []);
  return (
    <BottomSheet snapPoints={snaps} backgroundStyle={styles.sheet} handleIndicatorStyle={styles.handle}>
      <BottomSheetFlashList
        data={masjids}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<AppText style={styles.empty}>{t('card.empty')}</AppText>}
        renderItem={({ item }) => (
          <MasjidCard masjid={item} selected={item.id === selectedId} onPress={() => onSelect(item.id)} />
        )}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: colors.sand },
  handle: { backgroundColor: colors.muted },
  empty: { color: colors.muted, padding: 20 },
});
