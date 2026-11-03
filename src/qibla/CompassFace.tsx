import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '@/src/shared/theme/useColors';

export function CompassFace({ size = 220 }: { size?: number }) {
  const palette = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 220 220">
      <Circle cx={110} cy={110} r={100} fill={palette.white} stroke={palette.line} strokeWidth={1} />
      <Circle cx={110} cy={110} r={78} fill="none" stroke={palette.line} strokeWidth={1} />
      {Array.from({ length: 12 }).map((_, index) => {
        const angle = (index * 30 * Math.PI) / 180;
        const inner = index % 3 === 0 ? 70 : 84;
        return (
          <Path
            key={index}
            d={`M${110 + Math.sin(angle) * inner} ${110 - Math.cos(angle) * inner} L${110 + Math.sin(angle) * 92} ${110 - Math.cos(angle) * 92}`}
            stroke={index === 0 ? palette.amber : palette.muted}
            strokeWidth={index % 3 === 0 ? 2 : 1}
            strokeLinecap="round"
          />
        );
      })}
      <Path d="M110 38 L122 118 L110 108 L98 118 Z" fill={palette.primary} />
      <Path d="M110 182 L98 118 L110 128 L122 118 Z" fill={palette.line} />
      <Circle cx={110} cy={118} r={6} fill={palette.amber} />
    </Svg>
  );
}
