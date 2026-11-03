import BottomSheet, { BottomSheetFlashList } from '@gorhom/bottom-sheet';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NearbyMasjidDto } from '@/src/api/generated/model';
import { minutesUntil } from '@/src/modes/local-time';
import { haptic } from '@/src/shared/haptics';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { Skeleton } from '@/src/shared/ui/Skeleton';
import { useSheetBottomInset } from '@/src/shared/ui/screenInsets';
import { AddMasjid } from './AddMasjid';
import { MasjidCard } from './MasjidCard';

type Props = {
  masjids: NearbyMasjidDto[];
  selectedId: string | null;
  radiusM: number;
  lat: number;
  lng: number;
  onSelect: (id: string) => void;
  onSnap: (index: number) => void;
  onWiden: () => void;
  onSearch: () => void;
  status: 'ready' | 'loading' | 'error' | 'offline';
  onRetry: () => void;
};

export function MasjidSheet({ masjids, selectedId, radiusM, lat, lng, onSelect, onSnap, onWiden, onSearch, status, onRetry }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const bottomInset = useSheetBottomInset();
  const snaps = useMemo(() => [120, '50%', '100%'], []);
  const sorted = useMemo(() => [...masjids].sort((left, right) => rank(left) - rank(right)), [masjids]);
  const list = useRef<{ scrollToIndex: (args: { index: number; animated?: boolean }) => void } | null>(null);

  useEffect(() => {
    const index = sorted.findIndex((masjid) => masjid.id === selectedId);
    if (index >= 0) list.current?.scrollToIndex({ index, animated: true });
  }, [sorted, selectedId]);

  return (
    <BottomSheet
      snapPoints={snaps}
      bottomInset={bottomInset}
      backgroundStyle={[styles.sheet, { backgroundColor: palette.sand }]}
      handleIndicatorStyle={{ backgroundColor: palette.muted }}
      onChange={(index) => {
        onSnap(index);
        if (index === 2) haptic('medium');
      }}
    >
      <BottomSheetFlashList
        ref={list as never}
        data={status === 'loading' || status === 'error' ? [] : sorted}
        estimatedItemSize={112}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          status === 'loading' || status === 'error' ? undefined : (
            <View style={styles.header}>
              {status === 'offline' ? <AppText style={{ color: palette.muted }}>{t('nearby.offline')}</AppText> : null}
              <AppText numeric variant="title">{t('nearby.count', { count: sorted.length })}</AppText>
            </View>
          )
        }
        ListEmptyComponent={
          status === 'loading' ? (
            <Skeleton variant="cards" />
          ) : status === 'error' ? (
            <View style={styles.empty}>
              <AppText>{t('common.error')}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.retry')} onPress={onRetry} style={[styles.action, { backgroundColor: palette.primary }]}>
                <AppText style={{ color: palette.onPrimary }}>{t('common.retry')}</AppText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.empty}>
              <AppText>{t('card.empty')}</AppText>
              {radiusM < 5000 ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('nearby.wider')} onPress={onWiden} style={[styles.action, { backgroundColor: palette.primary }]}>
                  <AppText style={{ color: palette.onPrimary }}>{t('nearby.wider')}</AppText>
                </Pressable>
              ) : null}
              <Pressable accessibilityRole="button" accessibilityLabel={t('nearby.focusSearch')} onPress={onSearch} style={[styles.action, { backgroundColor: palette.white, borderColor: palette.line }]}>
                <AppText>{t('nearby.focusSearch')}</AppText>
              </Pressable>
              <AddMasjid lat={lat} lng={lng} />
            </View>
          )
        }
        renderItem={({ item }) => (
          <MasjidCard masjid={item} selected={item.id === selectedId} onPress={() => onSelect(item.id)} />
        )}
      />
    </BottomSheet>
  );
}

function rank(masjid: NearbyMasjidDto): number {
  const next = masjid.nextJamaat;
  if (!next?.jamaatTime) return Number.POSITIVE_INFINITY;
  const minutes = minutesUntil(next.jamaatTime, next.timezone);
  if (minutes === null) return Number.POSITIVE_INFINITY;
  return minutes < 0 ? 24 * 60 + minutes : minutes;
}

const styles = StyleSheet.create({
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 4 },
  empty: { padding: 20, gap: 12 },
  action: {
    minHeight: touchTarget,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
});
