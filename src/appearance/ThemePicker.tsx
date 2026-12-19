import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { hasIllustrations, WordPicture } from '../components/pictures';
import { Section } from '../components/Section';
import { Text } from '../components/Text';
import type { Locale } from '../content/types';
import type { WordId } from '../content/words';
import { COLORS, ThemeStyle, UI, RADIUS, SPACE } from '../theme';
import { PictureStyle, setPictureStyle, usePictureStyle } from './pictureStyle';
import { setTheme, standardColour, THEMES_SUPPORTED, useThemeId, useThemeStyle } from './store';
import { APPEARANCE_STRINGS, ThemeId, THEMES, type Theme } from './themes';

/** COLOUR_THEMES are the colours of the Standard style: light and dark, with the same calm shapes and type. */
const COLOUR_THEMES: readonly ThemeId[] = [ThemeId.Standard, ThemeId.Malam];

/**
 * ThemePicker is the Appearance card on the Me tab. It offers one main choice, the
 * style (Standard or Kids), which also decides the home screen (course outline or
 * trail map); Standard then offers its colours, and the word pictures offer their
 * two sets. Native builds cannot switch themes yet, so there the card shows only the
 * picture sets, and nothing at all until there is an illustration to choose.
 */
export function ThemePicker(props: { locale: Locale }) {
  if (!THEMES_SUPPORTED && !hasIllustrations()) return null;
  return (
    <Section>
      <StylePicker locale={props.locale} />
      <PicturePicker locale={props.locale} />
    </Section>
  );
}

/**
 * useAppearanceSummary names what is chosen now, such as "Standard · Night · Drawings", for the Me
 * page's Appearance row; it is null where ThemePicker would show nothing.
 */
export function useAppearanceSummary(locale: Locale): string | null {
  const active = useThemeId();
  const pictures = usePictureStyle();
  if (!THEMES_SUPPORTED && !hasIllustrations()) return null;
  const parts: string[] = [];
  if (THEMES_SUPPORTED) {
    const kids = THEMES[active].style !== ThemeStyle.Refined;
    parts.push(kids ? THEMES.classic.name[locale] : THEMES.standard.name[locale]);
    if (!kids && active !== ThemeId.Standard) parts.push(THEMES[active].name[locale]);
  }
  if (hasIllustrations()) {
    const set = PICTURE_SETS.find((p) => p.style === pictures) ?? PICTURE_SETS[0];
    parts.push(APPEARANCE_STRINGS[set.label][locale]);
  }
  return parts.join(' · ');
}

/** StylePicker offers Standard or Kids, then Standard's colours; it hides where themes are not supported. */
function StylePicker(props: { locale: Locale }) {
  const active = useThemeId();
  if (!THEMES_SUPPORTED) return null;
  const s = (key: keyof typeof APPEARANCE_STRINGS) => APPEARANCE_STRINGS[key][props.locale];
  const kids = THEMES[active].style !== ThemeStyle.Refined;
  const standardLook = kids ? standardColour() : active;
  return (
    <>
      <Group label={s('style')}>
        <View style={styles.row}>
          <Option selected={!kids} label={THEMES.standard.name[props.locale]} hint={s('standardHint')} onPress={() => setTheme(standardLook)}>
            <ThemePreview theme={THEMES[standardLook]} />
          </Option>
          <Option selected={kids} label={THEMES.classic.name[props.locale]} hint={s('kidsHint')} onPress={() => setTheme(ThemeId.Classic)}>
            <ThemePreview theme={THEMES.classic} />
          </Option>
        </View>
      </Group>
      <ColourPicker active={active} locale={props.locale} />
    </>
  );
}

/** PREVIEW_WORD is the word both picture-set options show, so the two sets compare side by side. */
const PREVIEW_WORD: WordId = '你好';

/** PICTURE_SETS lists the two picture sets with their name and hint keys. */
const PICTURE_SETS = [
  { style: PictureStyle.Illustrations, label: 'illustrations', hint: 'illustrationsHint' },
  { style: PictureStyle.Drawings, label: 'drawings', hint: 'drawingsHint' },
] as const;

/** PicturePicker chooses the set of word pictures in the Standard style; it shows once at least one illustration exists. */
function PicturePicker(props: { locale: Locale }) {
  const chosen = usePictureStyle();
  const kids = useThemeStyle() === ThemeStyle.Kids;
  // Kids always shows the cartoons, so there is nothing to choose there.
  if (kids || !hasIllustrations()) return null;
  const s = (key: keyof typeof APPEARANCE_STRINGS) => APPEARANCE_STRINGS[key][props.locale];
  return (
    <Group label={s('pictures')}>
      <View style={styles.row}>
        {PICTURE_SETS.map((set) => (
          <Option key={set.style} selected={chosen === set.style} label={s(set.label)} hint={s(set.hint)} onPress={() => setPictureStyle(set.style)}>
            <WordPicture word={PREVIEW_WORD} width={96} style={set.style} />
          </Option>
        ))}
      </View>
    </Group>
  );
}

/** ColourPicker lists the Standard style's colours; it only shows while that style is in use. */
function ColourPicker(props: { active: ThemeId; locale: Locale }) {
  if (THEMES[props.active].style !== ThemeStyle.Refined) return null;
  const s = (key: keyof typeof APPEARANCE_STRINGS) => APPEARANCE_STRINGS[key][props.locale];
  return (
    <Group label={s('colours')}>
      <View style={styles.swatches}>
        {COLOUR_THEMES.map((id) => (
          <Swatch
            key={id}
            theme={THEMES[id]}
            selected={id === props.active}
            label={id === ThemeId.Standard ? s('defaultColour') : THEMES[id].name[props.locale]}
            onPress={() => setTheme(id)}
          />
        ))}
      </View>
    </Group>
  );
}

/** Group is one labelled block inside the Appearance card. */
function Group(props: { label: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupLabel}>{props.label}</Text>
      {props.children}
    </View>
  );
}

/** Option is a selectable card with a picture on top and a name and one-line hint below. */
function Option(props: { selected: boolean; label: string; hint: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected }}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={[styles.option, props.selected && styles.optionOn]}
    >
      <View style={styles.picture}>
        {props.children}
        {props.selected && (
          <View style={styles.tickSlot}>
            <Tick />
          </View>
        )}
      </View>
      <View style={styles.optionText}>
        <Text style={[styles.optionLabel, props.selected && { color: UI.primaryInk }]} numberOfLines={1}>
          {props.label}
        </Text>
        <Text style={styles.optionHint} numberOfLines={2}>
          {props.hint}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * ThemePreview is a miniature screen painted in a theme's real colours: a header,
 * a card and the main button, whose depth shows the theme's style (flat or chunky).
 */
function ThemePreview(props: { theme: Theme }) {
  const p = props.theme.palette;
  const chunky = props.theme.style !== ThemeStyle.Refined;
  return (
    <View style={[styles.preview, { backgroundColor: props.theme.swatch[0] }]}>
      <View style={styles.previewHead}>
        <View style={[styles.previewDot, { backgroundColor: p.primary }]} />
        <View style={[styles.previewLine, { backgroundColor: p.lineEdge, width: '45%' }]} />
      </View>
      {chunky ? (
        <Svg width="100%" height={32} viewBox="0 0 64 32">
          <Path d="M14 6 C30 6 34 14 30 17 C26 21 34 26 44 26" stroke={COLORS.gold} strokeWidth={2.4} strokeDasharray="0.5 4" strokeLinecap="round" fill="none" />
          <Circle cx={14} cy={7} r={5} fill={COLORS.gold} />
          <Circle cx={30} cy={17} r={5.5} fill={p.primary} />
          <Circle cx={45} cy={26} r={4.5} fill={p.locked} stroke={p.lockedEdge} strokeWidth={1} />
          <Circle cx={50} cy={6} r={2.6} fill={COLORS.ink} />
          <Circle cx={58} cy={6} r={2.6} fill={COLORS.ink} />
          <Circle cx={54} cy={10} r={5.5} fill="#fff" stroke={COLORS.ink} strokeWidth={1} />
          <Circle cx={52} cy={10} r={1.3} fill={COLORS.ink} />
          <Circle cx={56} cy={10} r={1.3} fill={COLORS.ink} />
        </Svg>
      ) : (
        <View style={[styles.previewCard, { backgroundColor: p.surface, borderColor: p.line }]}>
          <View style={[styles.previewLine, { backgroundColor: p.ink, width: '60%', opacity: 0.75 }]} />
          <View style={[styles.previewLine, { backgroundColor: p.muted, width: '85%', opacity: 0.45 }]} />
        </View>
      )}
      <View
        style={[
          styles.previewButton,
          { backgroundColor: p.primary, borderColor: p.primaryEdge, borderBottomWidth: chunky ? 3 : 0, borderRadius: chunky ? 7 : 5 },
        ]}
      />
    </View>
  );
}

/** Swatch is a compact colour theme choice: a two-tone disc and the theme's name. */
function Swatch(props: { theme: Theme; selected: boolean; label: string; onPress: () => void }) {
  const [bg, main, accent] = props.theme.swatch;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected }}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={[styles.swatch, props.selected && styles.optionOn]}
    >
      <View style={[styles.disc, { backgroundColor: bg }]}>
        <View style={[styles.discHalf, { backgroundColor: main }]} />
        <View style={[styles.discDot, { backgroundColor: accent }]} />
      </View>
      <Text style={[styles.swatchLabel, props.selected && { color: UI.primaryInk }]} numberOfLines={1}>
        {props.label}
      </Text>
    </Pressable>
  );
}

/** Tick marks the chosen option. */
function Tick() {
  return (
    <View style={styles.tick}>
      <Svg width={10} height={10} viewBox="0 0 24 24">
        <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACE.sm },
  groupLabel: { fontSize: 13, fontWeight: '800', color: UI.muted },
  row: { flexDirection: 'row', gap: 10 },
  option: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: UI.line,
    backgroundColor: UI.surface,
    overflow: 'hidden',
  },
  optionOn: { borderColor: UI.primary, borderWidth: 2 },
  picture: { height: 88, backgroundColor: UI.bg, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: UI.line },
  optionText: { paddingHorizontal: 10, paddingVertical: SPACE.sm, gap: SPACE.xxs },
  tickSlot: { position: 'absolute', top: 8, right: 8 },
  optionLabel: { fontSize: 15, fontWeight: '800' },
  optionHint: { fontSize: 13, lineHeight: 16, color: UI.muted },
  preview: {
    width: 76,
    height: 70,
    borderRadius: RADIUS.sm,
    padding: 6,
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,.08)',
  },
  previewHead: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  previewDot: { width: 7, height: 7, borderRadius: RADIUS.xs },
  previewLine: { height: 4, borderRadius: 2 },
  previewCard: { flex: 1, borderRadius: RADIUS.xs, borderWidth: 1, padding: 5, gap: SPACE.xs },
  previewButton: { height: 11 },
  swatches: { flexDirection: 'row', gap: SPACE.sm },
  swatch: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: UI.line,
    backgroundColor: UI.surface,
  },
  disc: { width: 30, height: 30, borderRadius: 15, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(0,0,0,.1)' },
  discHalf: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 12 },
  discDot: { position: 'absolute', right: 5, top: 5, width: 8, height: 8, borderRadius: 4 },
  swatchLabel: { fontSize: 13, fontWeight: '700', color: UI.muted },
  tick: { width: 18, height: 18, borderRadius: 9, backgroundColor: UI.primary, alignItems: 'center', justifyContent: 'center' },
});
