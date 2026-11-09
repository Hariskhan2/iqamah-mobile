import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { duration, easing, spring } from '@/src/shared/theme/motion';
import { buttonLayout } from '@/src/shared/theme/tokens';
import { useSession } from '@/src/auth/session';
import { useColors } from '@/src/shared/theme/useColors';
import { AppText } from '@/src/shared/ui/AppText';
import { SignInForm } from './SignInForm';
import { mergeLocalBookmarks, useSignInSheet } from './sign-in-sheet';
import { appleSignIn, googleSignIn } from './providers';
import { BusyLabel } from './BusyLabel';
import { setTabBarHidden } from '@/src/shared/ui/tabBarVisibility';

export function SignInSheet() {
  const { t } = useTranslation();
  const palette = useColors();
  const insets = useSafeAreaInsets();
  const open = useSignInSheet((state) => state.open);
  const error = useSignInSheet((state) => state.error);
  const hide = useSignInSheet((state) => state.hide);
  const setError = useSignInSheet((state) => state.setError);
  const session = useSession((state) => state.session);
  const [email, setEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(open);
  const reduced = useReducedMotion();
  const translate = useSharedValue(reduced ? 0 : 420);
  const scrim = useSharedValue(open ? 1 : 0);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translate.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value }));
  const pan = Gesture.Pan()
    .activeOffsetY(12)
    .onUpdate((event) => {
      translate.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > 80 || event.velocityY > 800) runOnJS(hide)();
      else translate.value = reduced ? 0 : withSpring(0, spring.soft);
    });

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  useEffect(() => {
    if (open) {
      translate.value = reduced ? 0 : withSpring(0, spring.soft);
      scrim.value = reduced ? 1 : withTiming(1, { duration: duration.base, easing: easing.out });
      return;
    }
    translate.value = reduced ? 420 : withTiming(420, { duration: duration.base, easing: easing.in }, (finished) => {
      if (finished) runOnJS(setMounted)(false);
    });
    scrim.value = withTiming(0, { duration: reduced ? 0 : duration.base });
  }, [open, reduced, scrim, translate]);

  useEffect(() => {
    setTabBarHidden('signin', open);
    return () => setTabBarHidden('signin', false);
  }, [open]);

  useEffect(() => {
    if (!open || !session) return;
    void mergeLocalBookmarks().then((ok) => {
      if (ok) hide();
      else setError(t('detail.saveFailed'));
    });
  }, [hide, open, session, setError, t]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setError(message && message !== 'missing token' ? message : t('auth.failed'));
    } finally {
      setBusy(false);
    }
  }

  if (!mounted) return null;

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={hide}>
      <View style={styles.fill}>
      <Animated.View style={[styles.backdrop, scrimStyle]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('auth.notNow')} style={styles.fill} onPress={hide} />
      </Animated.View>
      <GestureDetector gesture={pan}>
      <Animated.View style={[styles.sheet, sheetStyle, { backgroundColor: palette.sand, paddingBottom: insets.bottom + 16 }]}>
        <AppText variant="title">{t('auth.keep')}</AppText>
        <AppText style={{ color: palette.muted }}>{t('auth.keepBody')}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={t('auth.google')} disabled={busy} onPress={() => void run(googleSignIn)} style={styles.hit} className="items-center justify-center rounded-card bg-primary dark:bg-primary-dark">
          <BusyLabel busy={busy} color={palette.onPrimary}>{t('auth.google')}</BusyLabel>
        </Pressable>
        {Platform.OS === 'ios' ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('auth.apple')} disabled={busy} onPress={() => void run(appleSignIn)} style={styles.hit} className="items-center justify-center rounded-card border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
            <BusyLabel busy={busy} color={palette.ink}>{t('auth.apple')}</BusyLabel>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={t('auth.emailInstead')} onPress={() => setEmail(true)} style={styles.hit} className="items-center justify-center rounded-card border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
          <AppText>{t('auth.emailInstead')}</AppText>
        </Pressable>
        {email ? <SignInForm mode="email" /> : null}
        {error ? <AppText style={{ color: palette.alertText }}>{error}</AppText> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={t('auth.notNow')} onPress={hide} style={styles.hit} className="items-center justify-center rounded-card">
          <AppText>{t('auth.notNow')}</AppText>
        </Pressable>
      </Animated.View>
      </GestureDetector>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(18, 38, 31, 0.35)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 10 },
  hit: { minHeight: buttonLayout.minHeight, paddingVertical: buttonLayout.paddingVertical, paddingHorizontal: buttonLayout.paddingHorizontal },
});
