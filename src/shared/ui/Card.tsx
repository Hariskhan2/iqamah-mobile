import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/src/shared/theme/tokens';

type Props = {
  children: ReactNode;
  hero?: boolean;
  className?: string;
  style?: ViewStyle;
};

export function Card({ children, hero = false, className = '', style }: Props) {
  if (hero) {
    return (
      <View style={style} className={`overflow-hidden rounded-card ${className}`}>
        <LinearGradient colors={[colors.primary, colors.verifiedText]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View className="p-4">{children}</View>
        </LinearGradient>
      </View>
    );
  }
  return (
    <View style={style} className={`rounded-card border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark ${className}`}>
      {children}
    </View>
  );
}
