import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Text } from '../../components/Text';
import { Button } from '../../components/ui';
import type { Locale, Unit } from '../../content/types';
import { jumpQuestionCount, passMark } from '../../state/levelTest';
import { SCRIM, UI, RADIUS, SPACE } from '../../theme';
import { pt } from './copy';
import { levelSpan, stageName, TextLink, unitRange } from './parts';
import { SHEET_IN } from '../../components/motion';

/** SECONDS_PER_QUESTION estimates how long a jump test takes, for the time shown before it starts. */
const SECONDS_PER_QUESTION = 24;

/**
 * JumpSheet explains a jump test before it starts: what it covers, how long it is and what
 * passing takes, and that failing costs nothing. It slides up over the home path.
 */
export function JumpSheet(props: { target: number; units: readonly Unit[]; locale: Locale; onStart: () => void; onClose: () => void }) {
  const { locale, units } = props;
  const count = jumpQuestionCount(units);
  const rows = [
    { label: pt(locale, 'covers'), value: unitRange(locale, units) },
    { label: pt(locale, 'questions'), value: pt(locale, 'questionsValue', { n: count, min: Math.round((count * SECONDS_PER_QUESTION) / 60) }) },
    { label: pt(locale, 'toPass'), value: pt(locale, 'toPassValue', { n: passMark(count) }) },
    { label: pt(locale, 'skills'), value: pt(locale, 'skillsValue') },
  ];
  return (
    <View style={styles.overlay}>
      <Animated.View entering={FadeIn} style={StyleSheet.absoluteFill}>
        <Pressable accessibilityRole="button" accessibilityLabel={pt(locale, 'notNow')} style={styles.dim} onPress={props.onClose} />
      </Animated.View>
      <Animated.View entering={SHEET_IN} style={styles.sheet}>
        <View style={styles.grab} />
        <View style={styles.tag}>
          <Text style={styles.tagText}>{pt(locale, 'jumpTest')}</Text>
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {pt(locale, 'jumpTitle', { what: levelSpan(units) })}
        </Text>
        <Text style={styles.hint}>{pt(locale, 'jumpHint', { target: stageName(locale, props.target) })}</Text>
        <View style={styles.table}>
          {rows.map((r, i) => (
            <View key={r.label} style={[styles.row, i > 0 && styles.rowLine]}>
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Text style={styles.rowValue}>{r.value}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.note}>{pt(locale, 'jumpNote')}</Text>
        <View style={styles.actions}>
          <Button label={pt(locale, 'startJump')} onPress={props.onStart} />
          <TextLink label={pt(locale, 'notNow')} onPress={props.onClose} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 20 },
  dim: { flex: 1, backgroundColor: SCRIM },
  sheet: {
    backgroundColor: UI.sheet,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SPACE.xl,
    paddingTop: 10,
    paddingBottom: SPACE.lg,
    gap: SPACE.sm,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: UI.lineEdge, alignSelf: 'center', marginBottom: 6 },
  tag: { alignSelf: 'flex-start', borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: UI.primarySoft },
  tagText: { fontSize: 13, fontWeight: '700', color: UI.primaryInk },
  title: { fontSize: 22, fontWeight: '800', color: UI.ink },
  hint: { fontSize: 14, lineHeight: 20, color: UI.muted },
  table: { borderRadius: RADIUS.lg, borderWidth: 1, borderColor: UI.line, backgroundColor: UI.surface, paddingHorizontal: 14, marginTop: 6 },
  // A value too long to sit beside its label wraps under it, left-aligned (Hui 12-18, J1); short ones stay on the right.
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: SPACE.md, rowGap: SPACE.xxs, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: UI.line },
  rowLabel: { fontSize: 14, color: UI.muted },
  rowValue: { fontSize: 14, fontWeight: '700', color: UI.ink },
  note: { fontSize: 13, lineHeight: 18, color: UI.muted },
  actions: { marginTop: 6 },
});
