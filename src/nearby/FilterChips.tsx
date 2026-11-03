import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';

type Props = {
  radiusM: number;
  soon: boolean;
  verified: boolean;
  onWithin: () => void;
  onSoon: () => void;
  onVerified: () => void;
};

export function FilterChips({ radiusM, soon, verified, onWithin, onSoon, onVerified }: Props) {
  const { t } = useTranslation();
  const palette = useColors();
  const unit = usePrefsStore((state) => state.unit);
  const within = t('nearby.within', { distance: formatDistance(radiusM, unit) });
  return (
    <>
      <Chip label={within} selected onPress={onWithin} />
      <Chip label={t('nearby.soon')} selected={soon} onPress={onSoon} />
      <Chip label={t('nearby.verifiedOnly')} selected={verified} onPress={onVerified} />
    </>
  );

  function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [
          styles.chip,
          pressed && styles.pressed,
          { backgroundColor: selected ? palette.primary : palette.white, borderColor: palette.line },
        ]}
      >
        <AppText numeric style={{ color: selected ? palette.onPrimary : palette.ink }}>
          {label}
        </AppText>
      </Pressable>
    );
  }
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTarget,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.98 }] },
});
