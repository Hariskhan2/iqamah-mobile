import { Pressable, StyleSheet, View } from 'react-native';
import { formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { AppText } from '@/src/shared/ui/AppText';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';

const RADII = [500, 1000, 2000, 5000] as const;

type Props = {
  value: number;
  onChange: (radiusM: number) => void;
};

export function RadiusChips({ value, onChange }: Props) {
  const palette = useColors();
  const unit = usePrefsStore((state) => state.unit);
  return (
    <View style={[styles.row, { backgroundColor: palette.white, borderColor: palette.line }]}>
      {RADII.map((radius) => {
        const selected = radius === value;
        const label = formatDistance(radius, unit);
        return (
          <Pressable
            key={radius}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onChange(radius)}
            style={[styles.chip, { backgroundColor: selected ? palette.primary : 'transparent' }]}
          >
            <AppText numeric style={{ color: selected ? palette.onPrimary : palette.ink }}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, marginTop: 12, borderWidth: 1, borderRadius: 999, padding: 4 },
  chip: {
    minHeight: touchTarget,
    minWidth: touchTarget,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
