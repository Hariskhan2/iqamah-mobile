import { View } from 'react-native';
import { formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { Chip } from '@/src/shared/ui/Chip';

const RADII = [500, 1000, 2000, 5000] as const;

type Props = {
  value: number;
  onChange: (radiusM: number) => void;
};

export function RadiusChips({ value, onChange }: Props) {
  const unit = usePrefsStore((state) => state.unit);
  return (
    <View className="mt-3 flex-row flex-wrap gap-2">
      {RADII.map((radius) => {
        const label = formatDistance(radius, unit);
        return <Chip key={radius} label={label} selected={radius === value} onPress={() => onChange(radius)} />;
      })}
    </View>
  );
}
