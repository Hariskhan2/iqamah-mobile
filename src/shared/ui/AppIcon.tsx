import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '@/src/shared/theme/useColors';

type Name = 'pin' | 'bookmark' | 'compass' | 'sliders' | 'search' | 'check';

type Props = {
  name: Name;
  color: string;
  size?: number;
  filled?: boolean;
};

export function AppIcon({ name, color, size = 24, filled = false }: Props) {
  const hole = useColors().white;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'pin' ? (
        <>
          <Path
            d="M12 21.2s6.2-6.1 6.2-10.4a6.2 6.2 0 1 0-12.4 0C5.8 15.1 12 21.2 12 21.2z"
            fill={filled ? color : 'none'}
            stroke={color}
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
          <Circle cx={12} cy={10.6} r={2.1} fill={filled ? hole : 'none'} stroke={color} strokeWidth={filled ? 0 : 1.7} />
        </>
      ) : null}
      {name === 'bookmark' ? (
        <Path
          d="M7 4.2h10a1 1 0 0 1 1 1V20l-6-3.2L6 20V5.2a1 1 0 0 1 1-1z"
          fill={filled ? color : 'none'}
          stroke={color}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
      ) : null}
      {name === 'compass' ? (
        <>
          <Circle cx={12} cy={12} r={8.2} fill="none" stroke={color} strokeWidth={1.7} />
          <Path d="M12 3.2v1.8M12 19v1.8M3.2 12h1.8M19 12h1.8" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M14.6 9.4 13 13l-3.6 1.6L11 11l3.6-1.6z" fill={filled ? color : 'none'} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
        </>
      ) : null}
      {name === 'sliders' ? (
        <>
          <Path d="M4 8h16M4 16h16" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
          <Circle cx={9} cy={8} r={2.1} fill={filled ? color : hole} stroke={color} strokeWidth={1.7} />
          <Circle cx={15} cy={16} r={2.1} fill={filled ? color : hole} stroke={color} strokeWidth={1.7} />
        </>
      ) : null}
      {name === 'search' ? (
        <>
          <Circle cx={11} cy={11} r={6} fill="none" stroke={color} strokeWidth={1.7} />
          <Path d="M15.6 15.6 20 20" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
        </>
      ) : null}
      {name === 'check' ? (
        <Path d="M5 12.5 9.2 17 19 7" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
    </Svg>
  );
}
