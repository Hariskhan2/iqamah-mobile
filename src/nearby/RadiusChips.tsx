import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/src/shared/ui/AppText';
import { colors, touchTarget } from '@/src/shared/theme/tokens';

const RADII = [500, 1000, 2000, 5000] as const;

type Props = {
  value: number;
  onChange: (radiusM: number) => void;
};

export function RadiusChips({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {RADII.map((radius) => {
        const selected = radius === value;
        return (
          <Pressable
            key={radius}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(radius)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <AppText numeric style={{ color: selected ? colors.white : colors.ink }}>
              {radius}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chip: {
    minHeight: touchTarget,
    minWidth: touchTarget,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.primary },
});
