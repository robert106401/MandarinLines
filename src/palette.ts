/**
 * palette.ts holds the plain colour data shared by every platform. Platform-specific
 * styling (CSS variables on the web, fixed values in the phone apps) lives in look.ts / look.web.ts.
 */

/**
 * COLORS is the app palette. Lantern red leads; jade marks success; sky marks
 * the learner's current pick; gold is for rewards. Every pressable surface has
 * a darker "edge" colour for the chunky 3D look.
 */
export const COLORS = {
  red: '#F2483A',
  redEdge: '#C7362A',
  redSoft: '#FFE6E1',
  paper: '#FFFCF7',
  card: '#FFFFFF',
  ink: '#2B2A35',
  muted: '#7A7684',
  line: '#ECE6DD',
  lineEdge: '#DCD4C8',
  gold: '#FFC23D',
  goldEdge: '#E09C00',
  goldSoft: '#FFF3D1',
  jade: '#2DB36B',
  jadeEdge: '#1F8A50',
  jadeSoft: '#DFF7E8',
  bad: '#EE4B4B',
  badEdge: '#C23232',
  badSoft: '#FFE3E3',
  sky: '#2E9BEA',
  skyEdge: '#1F78BC',
  skySoft: '#E2F2FD',
  locked: '#E5E0D8',
  lockedEdge: '#CCC5BA',
  flame: '#FF8A1F',
  plum: '#9B5DE5',
  plumEdge: '#7440BF',
  plumSoft: '#F1E6FD',
} as const;

/**
 * ThemeStyle is how a theme draws shapes beyond colour. Playful is the original
 * chunky look with the panda mascot, capitals and heavy type; Kids pushes it further
 * with rounder, thicker buttons for children; Refined has thin edges, sentence-case
 * labels, lighter weights and no mascot.
 */
export const ThemeStyle = { Playful: 'playful', Kids: 'kids', Refined: 'refined' } as const;
export type ThemeStyle = (typeof ThemeStyle)[keyof typeof ThemeStyle];

/**
 * UiToken names each colour that changes with the app theme. Illustrations keep
 * the fixed COLORS palette; screens, cards, buttons and bars use UI instead.
 */
export const UiToken = {
  bg: 'bg',
  surface: 'surface',
  ink: 'ink',
  muted: 'muted',
  line: 'line',
  lineEdge: 'lineEdge',
  locked: 'locked',
  lockedEdge: 'lockedEdge',
  primary: 'primary',
  primaryEdge: 'primaryEdge',
  primaryInk: 'primaryInk',
  primarySoft: 'primarySoft',
  primaryLine: 'primaryLine',
  goodSoft: 'goodSoft',
  badSoft: 'badSoft',
  goldSoft: 'goldSoft',
  goldInk: 'goldInk',
  badInk: 'badInk',
  goodInk: 'goodInk',
  stroke: 'stroke',
  skySoft: 'skySoft',
  plumSoft: 'plumSoft',
  bar: 'bar',
  sheet: 'sheet',
} as const;
export type UiToken = (typeof UiToken)[keyof typeof UiToken];

/** UiPalette is one value per themed colour. */
export type UiPalette = Readonly<Record<UiToken, string>>;

/** CLASSIC_UI is the original look; it is also the fallback wherever a theme cannot apply. */
export const CLASSIC_UI: UiPalette = {
  bg: COLORS.paper,
  surface: COLORS.card,
  ink: COLORS.ink,
  muted: COLORS.muted,
  line: COLORS.line,
  lineEdge: COLORS.lineEdge,
  locked: COLORS.locked,
  lockedEdge: COLORS.lockedEdge,
  primary: COLORS.red,
  primaryEdge: COLORS.redEdge,
  /** primaryInk is the primary colour dark (or, on a dark theme, light) enough to read as text: 4.5:1 on bg, surface and primarySoft. */
  primaryInk: '#B22D22',
  primarySoft: COLORS.redSoft,
  primaryLine: '#FFC9C0',
  goodSoft: COLORS.jadeSoft,
  badSoft: COLORS.badSoft,
  goldSoft: COLORS.goldSoft,
  /** goldInk is gold dark enough to read as text on paper and cards. */
  goldInk: '#A66E00',
  /** badInk and goodInk are the wrong and right colours as text: dark on light themes, light on a dark one, 4.5:1 on bg, surface and their soft tints. */
  badInk: '#C23232',
  goodInk: '#187A48',
  /** stroke outlines an empty control (a radio, a step number, a blank to fill): 3:1 on bg and surface, unlike lineEdge, which is only a button's lower lip. */
  stroke: '#8C877E',
  skySoft: COLORS.skySoft,
  plumSoft: COLORS.plumSoft,
  bar: COLORS.card,
  /** sheet is the opaque ground of a bottom sheet, which floats over the page and so can never be see-through. */
  sheet: COLORS.paper,
};

/** cssVar is the custom property that carries a themed colour on the web. */
export const cssVar = (token: UiToken): string => `--hp-${token}`;

/** STANDARD_UI is the default palette: warm paper, white cards, jade for actions and sky for the learner's pick. */
export const STANDARD_UI: UiPalette = {
  bg: '#FBFAF7',
  surface: '#FFFFFF',
  ink: '#22212A',
  muted: '#6C6875',
  line: '#E8E4DC',
  lineEdge: '#D9D4CA',
  locked: '#EFECE6',
  lockedEdge: '#D8D3C9',
  primary: '#1D874F',
  primaryEdge: '#156B3D',
  primaryInk: '#187A48',
  primarySoft: '#E4F4EA',
  primaryLine: '#B7E0C7',
  goodSoft: '#E4F4EA',
  badSoft: '#FCE8E6',
  goldSoft: '#FBF1DA',
  goldInk: '#94630A',
  badInk: '#C23232',
  goodInk: '#187A48',
  stroke: '#8C877E',
  skySoft: '#E6F1FB',
  plumSoft: '#F1EAFB',
  bar: '#FFFFFF',
  sheet: '#FBFAF7',
};

/** STANDARD_LEVEL_TINTS are the Standard look's pale HSK 1–4 section colours. */
export const STANDARD_LEVEL_TINTS = ['#FBEEEC', '#E9F5EE', '#E8F1FA', '#F1ECFA'] as const;

/**
 * RADIUS is the corner scale for cards, chips and buttons, so the same kind of box has the same corner on
 * every screen. A round dot or avatar uses half its size instead, and a pill uses RADIUS.pill.
 */
/** SCRIM is the one dim layer behind every sheet and pop-over, the same on every theme. */
export const SCRIM = 'rgba(29,28,36,0.45)';

export const RADIUS = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, pill: 999 } as const;

/**
 * SPACE is the spacing scale for padding, margins and gaps. New layout code picks from it; old screens move
 * over file by file, so a change of rhythm is one edit here rather than a hunt through every screen.
 */
export const SPACE = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
