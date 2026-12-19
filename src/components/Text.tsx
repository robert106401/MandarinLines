import type { ComponentRef, Ref } from 'react';
import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { useThemeStyle } from '../appearance/store';
import { ThemeStyle, UI, UI_FONT } from '../theme';

/**
 * refinedWeight tones down the playful look's black and extra-bold type for the
 * Standard look, so every screen gets calmer type without restyling each label.
 */
const refinedWeight = (weight: TextStyle['fontWeight']): TextStyle['fontWeight'] => {
  if (weight === '900' || weight === 900 || weight === 'black') return '700';
  if (weight === '800' || weight === 800) return '600';
  return weight;
};

/**
 * Text is the app's text primitive: React Native Text with the theme's font and ink
 * colour. It drops capitals and wide tracking from labels in every look, and calms the weights in the refined style.
 */
export function Text(props: TextProps & { ref?: Ref<ComponentRef<typeof RNText>> }) {
  const style = useThemeStyle();
  const flat: TextStyle = StyleSheet.flatten(props.style) ?? {};
  // No look shouts in capitals: they are harder to read, above all for children still learning English or Indonesian (K9).
  const caps = flat.textTransform === 'uppercase';
  const sentence: TextStyle = { textTransform: caps ? 'none' : flat.textTransform, letterSpacing: caps ? 0 : flat.letterSpacing };
  // Kids keeps its heavy rounded weights; the refined looks calm them down.
  const weight: TextStyle = style === ThemeStyle.Refined ? { fontWeight: refinedWeight(flat.fontWeight) } : {};
  return <RNText {...props} style={[styles.base, flat, sentence, weight]} />;
}

const styles = StyleSheet.create({ base: { fontFamily: UI_FONT, color: UI.ink } });
