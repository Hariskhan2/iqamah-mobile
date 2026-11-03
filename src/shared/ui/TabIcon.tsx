import { StyleSheet, View } from 'react-native';
import { AppIcon } from '@/src/shared/ui/AppIcon';

type Name = 'pin' | 'bookmark' | 'compass' | 'sliders';

type Props = {
  name: Name;
  color: string;
  focused: boolean;
};

export function TabIcon({ name, color, focused }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={{ opacity: focused ? 0 : 1 }}>
        <AppIcon name={name} color={color} filled={false} />
      </View>
      <View style={[styles.filled, { opacity: focused ? 1 : 0 }]}>
        <AppIcon name={name} color={color} filled />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 24, height: 24 },
  filled: { position: 'absolute' },
});
