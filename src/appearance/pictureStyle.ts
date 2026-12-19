import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { ThemeStyle } from '../theme';
import { useThemeStyle } from './store';

/**
 * PictureStyle is which set of word pictures the learner sees. Drawings are the
 * cartoon SVG scenes drawn in code (shown as "Cartoon"), which cover HSK 1–4 and the
 * lines; Illustrations are the painted image files in assets/art/words/, which also
 * cover the concrete HSK 5–6 words. Both sets stay in the app: a word missing from the
 * chosen set falls back to the other, then to its hanzi.
 */
export const PictureStyle = {
  Drawings: 'drawings',
  Illustrations: 'illustrations',
} as const;
export type PictureStyle = (typeof PictureStyle)[keyof typeof PictureStyle];

/**
 * defaultPictureStyle is the set a learner sees before choosing one: the painted illustrations,
 * which suit an adult learner, except in the Kids look, whose cartoon drawings belong to it.
 */
export const defaultPictureStyle = (theme: ThemeStyle): PictureStyle =>
  theme === ThemeStyle.Kids ? PictureStyle.Drawings : PictureStyle.Illustrations;

const KEY = 'hanyu.pictureStyle';

const isPictureStyle = (value: string | null): value is PictureStyle =>
  value !== null && (Object.values(PictureStyle) as readonly string[]).includes(value);

// null until the learner picks a set; the look's default applies meanwhile.
let current: PictureStyle | null = null;
const listeners = new Set<() => void>();
const notifyAll = () => listeners.forEach((notify) => notify());

// Storage is async on native, so the saved choice arrives just after the first render.
AsyncStorage.getItem(KEY)
  .then((saved) => {
    if (!isPictureStyle(saved) || saved === current) return;
    current = saved;
    notifyAll();
  })
  .catch(() => undefined);

/** setPictureStyle switches every word picture to the chosen set and remembers it on this device. */
export function setPictureStyle(style: PictureStyle): void {
  current = style;
  AsyncStorage.setItem(KEY, style).catch(() => undefined);
  notifyAll();
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/**
 * usePictureStyle returns the picture set in use, re-rendering when the learner picks another.
 * The Kids look always shows the cartoons: it is the children's mode (Hui 12-19), and the
 * painted set is drawn for adults.
 */
export function usePictureStyle(): PictureStyle {
  const chosen = useSyncExternalStore(subscribe, () => current);
  const theme = useThemeStyle();
  if (theme === ThemeStyle.Kids) return PictureStyle.Drawings;
  return chosen ?? defaultPictureStyle(theme);
}
