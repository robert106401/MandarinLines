import { useRef, type ReactNode } from 'react';
import { Modal, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SETTLE, SHEET_IN } from './motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useUiPalette } from '../appearance/store';
import type { Locale } from '../content/types';
import { SCRIM, UI, SPACE } from '../theme';
import { Text } from './Text';

/** SHEET_COPY is the wording every sheet shares. */
const SHEET_COPY = {
  close: { en: 'Close', id: 'Tutup' },
} as const;

/** DRAG_CLOSE is how far, in points, a pull on the handle must travel before letting go closes the sheet. */
const DRAG_CLOSE = 90;

/**
 * SheetKind says how a sheet is closed. An info sheet (the default) has a title row with a close
 * button. A choice sheet asks the learner to decide, so its own buttons (such as "Start" and
 * "Not now") are the way out and it shows no close button; tapping outside still means "not now".
 */
export const SheetKind = { Info: 'info', Choice: 'choice' } as const;
export type SheetKind = (typeof SheetKind)[keyof typeof SheetKind];

/**
 * Sheet is the app's one bottom sheet (半屏面板), for things the learner looks at and comes back
 * from without leaving the page: a grammar card's rule, a word, sign-in, sharing, a quick choice.
 * It rises from the bottom over a dimmed page, is only as tall as its content (at most 88% of the
 * screen, scrolling inside), keeps its footer buttons above the home indicator, and closes by the
 * close button, a tap on the dim, a pull down on the handle, Escape on the web or Back on Android.
 * Rendering it in a Modal lets any component open one, however deep, and still cover the tab bar.
 * The rules for when to use it are in docs/design-system.md.
 */
export function Sheet(props: {
  locale: Locale;
  onClose: () => void;
  title?: string;
  kind?: SheetKind;
  /** footer is pinned under the scrolling body, for the sheet's main action. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const palette = useUiPalette();
  const drag = useSharedValue(0);
  const closeRef = useRef(props.onClose);
  closeRef.current = props.onClose;
  const pull = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        drag.value = Math.max(0, g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > DRAG_CLOSE || g.vy > 1.2) return closeRef.current();
        drag.value = withTiming(0, SETTLE);
      },
      onPanResponderTerminate: () => {
        drag.value = withTiming(0, SETTLE);
      },
    }),
  ).current;
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.value }] }));
  const closeLabel = SHEET_COPY.close[props.locale];
  const choice = props.kind === SheetKind.Choice;
  const bottom = Math.max(insets.bottom, 16);

  return (
    <Modal transparent visible animationType="none" onRequestClose={props.onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}>
          <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} style={styles.dim} onPress={props.onClose} />
        </Animated.View>
        <Animated.View entering={SHEET_IN} style={[styles.sheet, { marginTop: insets.top + 24 }, dragStyle]}>
          <View {...pull.panHandlers} style={styles.head}>
            <View style={styles.grab} />
            {(props.title || !choice) && (
              <View style={styles.titleRow}>
                <Text style={styles.title} accessibilityRole="header" numberOfLines={2}>
                  {props.title ?? ''}
                </Text>
                {!choice && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={closeLabel}
                    onPress={props.onClose}
                    hitSlop={8}
                    style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24">
                      <Path d="M6 6l12 12M18 6L6 18" stroke={palette.muted} strokeWidth={2.6} strokeLinecap="round" />
                    </Svg>
                  </Pressable>
                )}
              </View>
            )}
          </View>
          <ScrollView
            style={styles.scroll}
            bounces={false}
            overScrollMode="never"
            contentContainerStyle={[styles.body, !props.footer && { paddingBottom: bottom }]}
            keyboardShouldPersistTaps="handled"
          >
            {props.children}
          </ScrollView>
          {props.footer && <View style={[styles.footer, { paddingBottom: bottom }]}>{props.footer}</View>}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  dim: { flex: 1, backgroundColor: SCRIM },
  sheet: {
    backgroundColor: UI.sheet,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    width: '100%',
    maxWidth: 560,
    maxHeight: '88%',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  head: { paddingTop: SPACE.sm, paddingHorizontal: SPACE.xl },
  grab: { width: 36, height: 5, borderRadius: 3, backgroundColor: UI.lineEdge, alignSelf: 'center', marginBottom: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 40 },
  title: { flex: 1, fontSize: 22, lineHeight: 28, fontWeight: '800', color: UI.ink },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: UI.surface },
  closePressed: { opacity: 0.6 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.sm, gap: SPACE.md },
  footer: { paddingHorizontal: SPACE.xl, paddingTop: SPACE.md, gap: 10, borderTopWidth: 1, borderTopColor: UI.line, backgroundColor: UI.sheet },
});
