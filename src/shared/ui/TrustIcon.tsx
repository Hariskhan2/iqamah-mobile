import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '@/src/shared/theme/useColors';

export function TrustIcon({ verified }: { verified: boolean }) {
  const palette = useColors();
  const color = verified ? palette.verifiedText : palette.alertText;
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      {verified ? (
        <Path d="M3 8.2 6.4 12 13 4.2" stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
      ) : (
        <Circle cx={8} cy={8} r={3} fill={color} />
      )}
    </Svg>
  );
}
