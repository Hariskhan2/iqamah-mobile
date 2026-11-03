import { useEffect, useRef, useState } from 'react';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { duration } from '@/src/shared/theme/motion';
import { fonts } from '@/src/shared/theme/tokens';
import { useColors } from '@/src/shared/theme/useColors';

type Props = {
  text: string;
  style?: StyleProp<TextStyle>;
};

export function CrossFadeText({ text, style }: Props) {
  const reduced = useReducedMotion();
  const palette = useColors();
  const opacity = useSharedValue(1);
  const seen = useRef(text);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (seen.current === text) return;
    if (reduced) {
      seen.current = text;
      setShown(text);
      return;
    }
    opacity.value = withTiming(0, { duration: duration.fast }, (finished) => {
      if (finished) runOnJS(apply)(text);
    });
  }, [opacity, reduced, text]);
  function apply(next: string) {
    seen.current = next;
    setShown(next);
    opacity.value = withTiming(1, { duration: duration.fast });
  }
  const motion = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.Text style={[styles.text, { color: palette.muted }, motion, style]}>{shown}</Animated.Text>;
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.jakarta, fontSize: 14, lineHeight: 22 },
});
