import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '@/src/shared/theme/useColors';

export function MasjidPin({ selected = false }: { selected?: boolean }) {
  const palette = useColors();
  return (
    <Svg width={28} height={36} viewBox="0 0 28 36">
      <Path
        d="M14 2c5.4 0 9 4.4 9 10.2 0 7.4-9 20.8-9 20.8S5 19.6 5 12.2C5 6.4 8.6 2 14 2z"
        fill={palette.primary}
      />
      <Path d="M9 13.2c0-3.2 2.2-5.6 5-5.6s5 2.4 5 5.6V16H9v-2.8z" fill={palette.sand} />
      <Circle cx={14} cy={31} r={3} fill={selected ? palette.amber : palette.sand} />
    </Svg>
  );
}
