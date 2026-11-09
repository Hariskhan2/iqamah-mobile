import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '@/src/shared/theme/useColors';

const GOLD = '#E9B45F';

export function MasjidPin({ selected: _selected = false }: { selected?: boolean }) {
  const palette = useColors();
  return (
    <Svg width={28} height={36} viewBox="0 0 28 36">
      <Path
        d="M14 1.6c6 0 10 4.6 10 10.4 0 7.6-10 22.2-10 22.2S4 19.6 4 12C4 6.2 8 1.6 14 1.6z"
        fill={palette.primary}
      />
      <Path d="M9.2 16.4v-3.2c0-2.7 2.1-4.8 4.8-4.8s4.8 2.1 4.8 4.8v3.2H9.2z" fill="#FFFFFF" />
      <Circle cx={14} cy={7.2} r={1.7} fill={GOLD} />
    </Svg>
  );
}
