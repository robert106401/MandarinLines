import type { Gloss } from '../content/types';
import { COLORS, FONT, FONT_SYSTEM, STANDARD_LEVEL_TINTS, STANDARD_UI, ThemeStyle, type UiPalette } from '../theme';

/** ThemeId names each look the learner can pick under Me → Appearance. */
export const ThemeId = {
  Standard: 'standard',
  Classic: 'classic',
  Malam: 'malam',
} as const;
export type ThemeId = (typeof ThemeId)[keyof typeof ThemeId];

/**
 * HomeLayout is how the home screen lays out lessons: Map is the winding game-style
 * trail, List the structured course outline. It follows the style: Kids gets the map,
 * Standard and its colours the outline.
 */
export const HomeLayout = { Map: 'map', List: 'list' } as const;
export type HomeLayout = (typeof HomeLayout)[keyof typeof HomeLayout];

/** DEFAULT_THEME is the look a new learner sees: the calm Standard look, not the playful kids' one. */
export const DEFAULT_THEME: ThemeId = ThemeId.Standard;

/**
 * Theme is one complete look: the themed UI colours, what paints behind every
 * screen, whether floating bars are frosted, and the three colours its picker
 * thumbnail shows. Illustrations and HSK level colours never change; the
 * panda mascot only appears in the playful style.
 */
export type Theme = {
  name: Gloss;
  palette: UiPalette;
  /** backdrop is the CSS background painted behind the app (screens with a transparent bg show it). */
  backdrop: string;
  /** blur is the backdrop-filter of floating bars and sheets, or none. */
  blur: string;
  dark: boolean;
  /** style says how shapes, type and the mascot are drawn, beyond colour. */
  style: ThemeStyle;
  /** font is the UI type stack. */
  font: string;
  /** levelTints repaints the pale HSK 1–4 section colours where the classic ones would clash. */
  levelTints?: readonly [string, string, string, string];
  /** lineSofts repaints each learning line's pale colour (by line id) where the light one would glare and hide light text. */
  lineSofts?: Readonly<Record<string, string>>;
  /** lineInks repaints each learning line's text colour (by line id) so it reads on a dark surface. */
  lineInks?: Readonly<Record<string, string>>;
  swatch: readonly [string, string, string];
};

/** KIDS_UI is the children's palette: white cards and green actions over a sky backdrop, with soft blue lines. */
const KIDS_UI: UiPalette = {
  bg: 'transparent',
  surface: '#FFFFFF',
  ink: '#2A2D4A',
  muted: '#62698F',
  line: '#D5E5F5',
  lineEdge: '#B4CBE4',
  locked: '#E4EDF6',
  lockedEdge: '#C0D2E6',
  // Green like Standard (K2, rule G1): coral sat too close to the wrong-answer red and the HSK red, and a colour
  // must mean the same in every look. White text on it is 4.5:1; the chunky lip keeps the Kids feel.
  primary: '#1D874F',
  primaryEdge: '#13683A',
  primaryInk: '#187A48',
  primarySoft: '#E0F5E8',
  primaryLine: '#A8E0BF',
  goodSoft: COLORS.jadeSoft,
  badSoft: COLORS.badSoft,
  goldSoft: COLORS.goldSoft,
  goldInk: '#A66E00',
  badInk: '#C23232',
  goodInk: '#187A48',
  stroke: '#6F8FB8',
  skySoft: COLORS.skySoft,
  plumSoft: COLORS.plumSoft,
  bar: '#FFFFFF',
  // The page ground is see-through to show the sky, so sheets need their own white (K1).
  sheet: '#FFFFFF',
};

/** CLOUDS is the Kids backdrop: soft white clouds drifting over a morning sky. */
const CLOUDS = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220" viewBox="0 0 260 220"><g fill="#fff">' +
    '<path d="M24 58a16 16 0 0 1 22-15a22 22 0 0 1 40 6a14 14 0 0 1 4 27H30a12 12 0 0 1-6-18z" opacity=".75"/>' +
    '<path d="M150 150a12 12 0 0 1 17-11a17 17 0 0 1 31 5a11 11 0 0 1 3 21h-46a9 9 0 0 1-5-15z" opacity=".6"/>' +
    '<circle cx="214" cy="40" r="3" opacity=".8"/><circle cx="96" cy="190" r="2.5" opacity=".8"/></g></svg>',
)}")`;

/** KIDS_BACKDROP layers the clouds over a sky that warms toward the bottom. */
const KIDS_BACKDROP = `${CLOUDS}, linear-gradient(180deg, #CDEBFF 0%, #E6F5FF 45%, #FFF6E6 100%) fixed`;

/**
 * THEMES lists every look. There are two styles: Kids (Classic, the playful look kept
 * for children) and Standard, which comes light (Standard) or dark (Malam), with the same refined shapes
 * and type.
 */
export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  standard: {
    name: { en: 'Standard', id: 'Standar' },
    palette: STANDARD_UI,
    backdrop: STANDARD_UI.bg,
    blur: 'none',
    dark: false,
    style: ThemeStyle.Refined,
    font: FONT_SYSTEM,
    levelTints: STANDARD_LEVEL_TINTS,
    swatch: [STANDARD_UI.bg, STANDARD_UI.primary, COLORS.sky],
  },
  classic: {
    name: { en: 'Kids', id: 'Anak' },
    palette: KIDS_UI,
    backdrop: KIDS_BACKDROP,
    blur: 'none',
    dark: false,
    style: ThemeStyle.Kids,
    font: FONT.ui,
    swatch: ['#CDEBFF', KIDS_UI.primary, COLORS.gold],
  },
  malam: {
    name: { en: 'Night', id: 'Malam' },
    palette: {
      bg: '#12142A',
      surface: '#1E2244',
      ink: '#ECEEFF',
      muted: '#A3A8D6',
      line: '#2E3360',
      lineEdge: '#0C0E22',
      locked: '#262A4D',
      lockedEdge: '#4F5590',
      // Green like Standard: the old pink sat too close to the error red and the HSK 1 red (rule G1).
      primary: '#1D874F',
      primaryEdge: '#156B3D',
      primaryInk: '#5FD79B',
      primarySoft: '#163A2E',
      primaryLine: '#2A6B4C',
      goodSoft: '#163A2E',
      badSoft: '#41202A',
      goldSoft: '#3A3120',
      goldInk: '#FFC23D',
      badInk: '#FF9A8F',
      goodInk: '#5FD79B',
      stroke: '#6C72AE',
      skySoft: '#182F4A',
      plumSoft: '#2C2148',
      bar: '#171A36',
      sheet: '#12142A',
    },
    backdrop: '#12142A',
    blur: 'none',
    dark: true,
    style: ThemeStyle.Refined,
    font: FONT_SYSTEM,
    levelTints: ['#2E1D33', '#15302A', '#172A44', '#261E44'],
    lineSofts: { hsk: '#3A1F24', life: '#15332F', work: '#1C2748', study: '#2A2148', csca: '#2B2F1C' },
    lineInks: { hsk: '#FF9A8F', life: '#5FD3BF', work: '#9DB4EE', study: '#C3A2EA', csca: '#C6D27A' },
    swatch: ['#12142A', '#1D874F', '#3DDCFF'],
  },
};

/** APPEARANCE_STRINGS is the copy of the theme picker. */
export const APPEARANCE_STRINGS = {
  title: { en: 'Appearance', id: 'Tampilan' },
  style: { en: 'Style', id: 'Gaya' },
  standardHint: { en: 'Calm look, course outline home', id: 'Tampilan tenang, beranda daftar materi' },
  kidsHint: { en: 'For children: the panda, a trail map, cartoons', id: 'Untuk anak: panda, peta jalur, kartun' },
  colours: { en: 'Colour', id: 'Warna' },
  defaultColour: { en: 'Default', id: 'Bawaan' },
  pictures: { en: 'Word pictures', id: 'Gambar kosakata' },
  drawings: { en: 'Cartoon', id: 'Kartun' },
  drawingsHint: { en: 'Bright cartoons for HSK 1–4', id: 'Kartun ceria untuk HSK 1–4' },
  illustrations: { en: 'Illustrations', id: 'Ilustrasi' },
  illustrationsHint: { en: 'Painted scenes for every level', id: 'Adegan berwarna untuk semua level' },
  hintOffer: { en: 'This word also has a painted illustration.', id: 'Kata ini juga punya ilustrasi berwarna.' },
  hintTry: { en: 'Try it', id: 'Coba' },
  hintClose: { en: 'Close', id: 'Tutup' },
  hintSwitched: {
    en: 'Now showing illustrations. Change anytime in Me › Appearance.',
    id: 'Kini menampilkan ilustrasi. Ubah kapan saja di Saya › Tampilan.',
  },
} as const satisfies Record<string, Gloss>;
