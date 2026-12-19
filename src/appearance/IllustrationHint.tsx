import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { WORD_IMAGES } from '../art/wordImages';
import { Text } from '../components/Text';
import type { Locale } from '../content/types';
import type { WordId } from '../content/words';
import { ThemeStyle, UI, RADIUS, SPACE } from '../theme';
import { PictureStyle, setPictureStyle, usePictureStyle } from './pictureStyle';
import { useThemeStyle } from './store';
import { APPEARANCE_STRINGS } from './themes';

const KEY = 'hanyu.illustrationHint';

/** MAX_SHOWS is how many sessions may carry the hint before it stops asking for good. */
const MAX_SHOWS = 3;

/** HintRecord is what the device remembers about the hint: closed for good, and how many sessions have shown it. */
type HintRecord = { closed: boolean; shows: number };

let record: HintRecord | undefined;
const listeners = new Set<() => void>();
const save = (next: HintRecord) => {
  record = next;
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  listeners.forEach((notify) => notify());
};

AsyncStorage.getItem(KEY)
  .then((raw) => {
    const saved: Partial<HintRecord> = raw ? JSON.parse(raw) : {};
    record = { closed: saved.closed === true, shows: typeof saved.shows === 'number' ? saved.shows : 0 };
    listeners.forEach((notify) => notify());
  })
  .catch(() => {
    record = { closed: true, shows: MAX_SHOWS };
  });

/** sessionWord is the one word this session shows the hint on, so it appears on a single card per visit. */
let sessionWord: WordId | undefined;

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/**
 * HintStep is the hint's state on this card: offering the switch, or confirming it
 * was made (with where to change it back).
 */
const HintStep = { Offer: 'offer', Switched: 'switched' } as const;
type HintStep = (typeof HintStep)[keyof typeof HintStep];

/**
 * IllustrationHint is a one-line nudge under a new-word card for learners still on the
 * drawings: this word has a painted illustration, tap to try it. It shows on one card per
 * session, at most three sessions, and never again once tapped or closed, so it stays quiet.
 */
export function IllustrationHint(props: { word: WordId; locale: Locale }) {
  const chosen = usePictureStyle();
  const kids = useThemeStyle() === ThemeStyle.Kids;
  const saved = useSyncExternalStore(subscribe, () => record);
  const [step, setStep] = useState<HintStep>(HintStep.Offer);
  const s = (key: keyof typeof APPEARANCE_STRINGS) => APPEARANCE_STRINGS[key][props.locale];

  if (step === HintStep.Switched) return <HintRow text={s('hintSwitched')} />;
  // Kids keeps its cartoons (Hui 12-19, Kids is for children), so it never offers the painted set.
  if (kids || !saved || saved.closed || chosen !== PictureStyle.Drawings || !WORD_IMAGES[props.word]) return null;
  if (sessionWord === undefined) {
    if (saved.shows >= MAX_SHOWS) return null;
    sessionWord = props.word;
    save({ ...saved, shows: saved.shows + 1 });
  }
  if (sessionWord !== props.word) return null;

  const tryIllustrations = () => {
    setStep(HintStep.Switched);
    save({ ...saved, closed: true });
    setPictureStyle(PictureStyle.Illustrations);
  };
  return (
    <HintRow text={s('hintOffer')}>
      <Pressable accessibilityRole="button" onPress={tryIllustrations} style={styles.action} hitSlop={6}>
        <Text style={styles.actionText}>{s('hintTry')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={s('hintClose')}
        onPress={() => save({ ...saved, closed: true })}
        hitSlop={10}
        style={styles.close}
      >
        <Svg width={12} height={12} viewBox="0 0 24 24">
          <Path d="M6 6l12 12M18 6L6 18" stroke={UI.muted} strokeWidth={2.6} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </HintRow>
  );
}

/** HintRow is the hint's quiet strip: a sparkle, one line of text and its controls. */
function HintRow(props: { text: string; children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Svg width={14} height={14} viewBox="0 0 24 24">
        <Path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill={UI.primary} />
      </Svg>
      <Text style={styles.text} numberOfLines={2}>
        {props.text}
      </Text>
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: 10,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
    backgroundColor: UI.primarySoft,
  },
  text: { flex: 1, fontSize: 13, lineHeight: 17, color: UI.ink },
  action: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.sm, backgroundColor: UI.surface },
  actionText: { fontSize: 13, fontWeight: '800', color: UI.primaryInk },
  close: { padding: SPACE.xxs },
});
