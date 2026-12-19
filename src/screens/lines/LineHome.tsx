import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { tabScrollRef } from '../../components/tabScroll';
import Svg, { Circle, G, Line as SvgLine, Path, Rect, Text as SvgText } from 'react-native-svg';
import { BrandGlyph } from '../../brand/Brand';
import { Text } from '../../components/Text';
import { StationStrip, type Station } from '../../components/StationStrip';
import { SegmentedTabs } from '../../components/SegmentedTabs';
import { UnitGoal, UnitHead, UnitTone } from '../../components/UnitHead';
import { LessonStep } from '../../components/LessonStep';
import { LessonState } from '../../state/course';
import { useCardShape } from '../../components/ui';
import { EXPLORE_LABEL } from '../../components/TabBar';
import { SCENE_INK, SceneWordTag } from '../../components/SceneWordTag';
import { getWord } from '../../content/words';
import { COURSE } from '../../content/course';
import { CSCA, HSK_RED, LIFE, LineId, LINES, lineOf, STUDY, WORK, type Line, type LineSection, type LineStop } from '../../content/lines';
import type { Gloss, HskLevel, Lesson, Locale, Unit } from '../../content/types';
import { STATION_IMAGES } from '../../art/stationImages';
import { useHomeLayout, useThemeStyle } from '../../appearance/store';
import { HomeLayout } from '../../appearance/themes';
import { LessonTrail } from '../../components/LessonTrail';
import { COLORS, FONT, SCRIM, lineInk, lineSoft, ThemeStyle, UI, RADIUS, SPACE } from '../../theme';

/** LINE_COPY holds the wording of the line chip, the line map and the branch-line homes. */
export const LINE_COPY = {
  hsk: { en: 'HSK path', id: 'Jalur HSK' },
  hskTagline: { en: 'The system: words and grammar, level by level', id: 'Sistemnya: kosakata dan tata bahasa, level demi level' },
  mapTitle: { en: 'Your learning lines', id: 'Jalur belajarmu' },
  mapHint: { en: 'Switch lines any time; each keeps its own progress.', id: 'Ganti jalur kapan saja; kemajuan tiap jalur tersimpan sendiri.' },
  close: { en: 'Close', id: 'Tutup' },
  mapButton: { en: 'Map', id: 'Peta' },
  current: { en: 'You are here', id: 'Kamu di sini' },
  after: { en: 'Best after HSK', id: 'Paling pas setelah HSK' },
  open: { en: 'Open', id: 'Terbuka' },
  soon: { en: 'Coming soon', id: 'Segera hadir' },
  scenes: { en: 'scenes', id: 'adegan' },
  units: { en: 'units', id: 'unit' },
  goal: { en: 'After this you can', id: 'Setelah ini kamu bisa' },
  start: { en: 'Start', id: 'Mulai' },
  suggest: { en: 'Suggested level', id: 'Level yang disarankan' },
  early: {
    en: 'This line works best once you finish HSK',
    id: 'Jalur ini paling pas setelah kamu menyelesaikan HSK',
  },
  earlyTail: { en: 'You can still try it now.', id: 'Kamu tetap bisa mencobanya sekarang.' },
  forkLife: { en: 'Daily life line is open', id: 'Jalur hidup sehari-hari sudah terbuka' },
  forkWork: { en: 'Work line is open', id: 'Jalur kerja sudah terbuka' },
  forkStudy: { en: 'Study in China line is open', id: 'Jalur kuliah di Tiongkok sudah terbuka' },
  exploreTitle: {
    en: 'Free scholarship check, universities, scholarships and advisors',
    id: 'Cek beasiswa gratis, universitas, beasiswa, dan konsultan',
  },
  exploreLink: { en: 'Open in', id: 'Buka di' },
  studyStory: { en: "Rizky and Ayu's year · Haichuan University, Hangzhou", id: 'Setahun Rizky dan Ayu · Universitas Haichuan, Hangzhou' },
  cscaSoon: { en: 'Practice for this subject is coming soon.', id: 'Latihan untuk mata uji ini segera hadir.' },
  cscaLink: { en: 'Applying to a degree? CSCA prep is its own line', id: 'Mau daftar S1? Persiapan CSCA ada di jalurnya sendiri' },
  cscaOpen: { en: 'Open CSCA', id: 'Buka CSCA' },
  forkHint: { en: 'Put what you learned to use →', id: 'Pakai yang sudah kamu pelajari →' },
  workStory: { en: "Dewi's story · Haixing Tech, Jakarta", id: 'Kisah Dewi · Haixing Tech, Jakarta' },
  packs: { en: 'Role packs', id: 'Paket peran' },
  departments: { en: 'departments', id: 'departemen' },
  lessons: { en: 'lessons', id: 'pelajaran' },
} satisfies Record<string, Gloss>;

/** SLOGAN is the app's line-map motto, shown in simple Chinese with its meaning underneath. */
export const SLOGAN = {
  hanzi: '你的路，你来走。',
  gloss: { en: 'Your path, your way.', id: 'Jalurmu, pilihanmu.' },
} as const;


const unitDone = (unit: Unit, completed: readonly string[]) => unit.lessons.every((l) => completed.includes(l.id));

/** levelDone reports whether every unit of an HSK level is finished. */
export const levelDone = (level: HskLevel, completed: readonly string[]) =>
  COURSE.filter((u) => u.level === level).every((u) => unitDone(u, completed));

/** currentHskLevel is the level of the first unfinished HSK unit, or the top level once all are done. */
export const currentHskLevel = (completed: readonly string[]): HskLevel =>
  COURSE.find((u) => !unitDone(u, completed))?.level ?? COURSE[COURSE.length - 1].level;

/** stopsDone counts a branch line's finished stops. */
const stopsDone = (line: Line, completed: readonly string[]) =>
  line.sections.flatMap((s) => s.stops).filter((st) => st.unit && unitDone(st.unit, completed)).length;

const stopCount = (line: Line) => line.sections.reduce((n, s) => n + s.stops.length, 0);

/** colorOf gives a line's map colour. */
export const colorOf = (id: LineId) => (id === LineId.Hsk ? HSK_RED : lineOf(id).color);

/** startingLine picks the home line after first-run goals: the first goal whose suggested HSK level is done, else HSK. */
export const startingLine = (goals: readonly LineId[], completed: readonly string[]): LineId =>
  LINES.find((l) => goals.includes(l.id) && levelDone(l.opensAfter, completed))?.id ?? LineId.Hsk;

/**
 * LineSwitch sits at the top of the home screen and shows every learning line at once, so learners
 * see there is more than HSK without having to discover a menu. Lines the learner picked as goals
 * carry a small star. The line map opens from MapButton in the top bar.
 */
export function LineSwitch(props: {
  line: LineId;
  goals: readonly LineId[];
  locale: Locale;
  onSelect: (line: LineId) => void;
}) {
  const ids = [LineId.Hsk, ...LINES.map((l) => l.id)];
  const nameOf = (id: LineId) => {
    const line = LINES.find((l) => l.id === id);
    return line ? (line.short ?? line.name)[props.locale] : 'HSK';
  };
  return (
    <View style={styles.switchWrap}>
      <SegmentedTabs
        segments={ids.map((id) => ({
          id,
          name: nameOf(id),
          lead: <View style={[styles.segmentDot, { backgroundColor: colorOf(id) }]} />,
          trail: props.goals.includes(id) ? <GoalStar color={colorOf(id)} /> : undefined,
        }))}
        selected={props.line}
        onSelect={props.onSelect}
      />
    </View>
  );
}

/**
 * MapButton sits in the home screen's top bar and opens the line map. Its icon is the brand's
 * interchange glyph, itself a tiny map of the lines in their own colours.
 */
export function MapButton(props: { locale: Locale; onPress: () => void; /** iconOnly drops the word on the narrowest phones, where the home top bar is full. */ iconOnly?: boolean }) {
  const label = LINE_COPY.mapButton[props.locale];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={LINE_COPY.mapTitle[props.locale]}
      onPress={props.onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.mapButton, pressed && styles.pressed]}
    >
      <BrandGlyph size={16} />
      {!props.iconOnly && <Text style={styles.mapButtonText}>{label}</Text>}
    </Pressable>
  );
}

/** GoalStar marks a line the learner chose as one of their goals. */
function GoalStar(props: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill={props.color} />
    </Svg>
  );
}

/**
 * LineMap is the sheet the line switch's map link opens: a metro-style map where HSK is the trunk and the
 * life and work lines branch off at the level they suit, then one card per line to switch to it.
 */
export function LineMap(props: {
  line: LineId;
  hskLevel: HskLevel;
  completed: readonly string[];
  locale: Locale;
  onSelect: (line: LineId) => void;
  onClose: () => void;
}) {
  const { locale, completed } = props;
  const cardShape = useCardShape();
  const rows = [
    { id: LineId.Hsk, name: LINE_COPY.hsk[locale], tagline: LINE_COPY.hskTagline[locale], status: `HSK ${props.hskLevel}` },
    ...LINES.map((l) => ({
      id: l.id,
      name: l.name[locale],
      tagline: l.tagline[locale],
      status: `${stopsDone(l, completed)}/${stopCount(l)} ${(l.id === LineId.Life ? LINE_COPY.scenes : LINE_COPY.units)[locale]} · ${
        levelDone(l.opensAfter, completed) ? LINE_COPY.open[locale] : `${LINE_COPY.after[locale]} ${l.opensAfter}`
      }`,
    })),
  ];
  return (
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel={LINE_COPY.close[locale]} style={styles.dim} onPress={props.onClose} />
      <View style={styles.sheet}>
        <View style={styles.grab} />
        <Text style={styles.sheetTitle} accessibilityRole="header">
          {LINE_COPY.mapTitle[locale]}
        </Text>
        <Text style={styles.slogan}>
          {SLOGAN.hanzi} <Text style={styles.sloganGloss}>{SLOGAN.gloss[locale]}</Text>
        </Text>
        <Text style={styles.sheetHint}>{LINE_COPY.mapHint[locale]}</Text>
        <ScrollView contentContainerStyle={styles.sheetScroll}>
          <MetroMap hskLevel={props.hskLevel} locale={locale} />
          {rows.map((r) => {
            const on = r.id === props.line;
            const color = colorOf(r.id);
            return (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={r.name}
                onPress={() => props.onSelect(r.id)}
                style={({ pressed }) => [
                  styles.lineCard,
                  cardShape,
                  on && { borderColor: color, backgroundColor: UI.surface },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.lineBar, { backgroundColor: color }]} />
                <View style={styles.flex}>
                  <Text style={styles.lineName}>{r.name}</Text>
                  <Text style={styles.lineTagline}>{r.tagline}</Text>
                  <Text style={[styles.lineStatus, { color }]}>{on ? `${LINE_COPY.current[locale]} · ${r.status}` : r.status}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

/**
 * MetroMap draws the line network: the HSK trunk top to bottom, branches leaving it to the right.
 * hskLevel marks where the learner is; the first-run intro leaves it out to show the network alone.
 * height defaults to the map's own 340 and may be "100%" to fit a box.
 */
export function MetroMap(props: { hskLevel?: HskLevel; locale: Locale; height?: number | string }) {
  const x0 = 34;
  const ys = [34, 104, 174, 244];
  const life = LIFE.sections.map((s) => s.name[props.locale]);
  const label = { fontFamily: FONT.ui, fontWeight: '800' as const };
  return (
    <Svg width="100%" height={props.height ?? 340} viewBox="0 0 340 340" accessibilityLabel={LINE_COPY.mapTitle[props.locale]}>
      <SvgLine x1={x0} y1={ys[0]} x2={x0} y2={ys[3]} stroke={HSK_RED} strokeWidth={9} strokeLinecap="round" />
      <SvgLine x1={x0} y1={ys[3]} x2={x0} y2={330} stroke={HSK_RED} strokeWidth={9} strokeDasharray="2 12" strokeLinecap="round" opacity={0.45} />
      {/* Daily life branches off at HSK 1. */}
      <Path d={`M${x0} ${ys[0]} H322`} stroke={LIFE.color} strokeWidth={9} strokeLinecap="round" />
      <SvgText x={x0 + 22} y={18} fontSize={11.5} fill={LIFE.edge} {...label}>
        {LIFE.name[props.locale]}
      </SvgText>
      {life.map((name, i) => {
        const x = 142 + i * 36;
        return (
          <G key={name}>
            <Circle cx={x} cy={ys[0]} r={7} fill="#fff" stroke={LIFE.color} strokeWidth={3.5} />
            <SvgText x={x} y={i % 2 === 0 ? ys[0] + 24 : ys[0] - 13} fontSize={10.5} fill={UI.muted} textAnchor="middle" {...label}>
              {name}
            </SvgText>
          </G>
        );
      })}
      {/* Work branches off at HSK 3. */}
      <Path d={`M${x0} ${ys[2]} H322`} stroke={WORK.color} strokeWidth={9} strokeLinecap="round" />
      <SvgText x={112} y={ys[2] - 16} fontSize={11.5} fill={WORK.edge} {...label}>
        {WORK.name[props.locale]}
      </SvgText>
      {WORK.sections.filter((s) => !s.pack).map((s, i) => {
        const x = 130 + i * 86;
        return (
          <G key={s.id}>
            <Circle cx={x} cy={ys[2]} r={7} fill="#fff" stroke={WORK.color} strokeWidth={3.5} />
            <SvgText x={x} y={ys[2] + 24} fontSize={10.5} fill={UI.muted} textAnchor="middle" {...label}>
              {s.icon}
            </SvgText>
          </G>
        );
      })}
      {/* Study in China branches off at HSK 4. */}
      <Path d={`M${x0} ${ys[3]} H322`} stroke={STUDY.color} strokeWidth={9} strokeLinecap="round" />
      <SvgText x={112} y={ys[3] - 16} fontSize={11.5} fill={STUDY.edge} {...label}>
        {STUDY.name[props.locale]}
      </SvgText>
      {STUDY.sections.map((s, i) => {
        const x = 130 + i * 46;
        return (
          <G key={s.id}>
            <Circle cx={x} cy={ys[3]} r={7} fill="#fff" stroke={STUDY.color} strokeWidth={3.5} />
            <SvgText x={x} y={ys[3] + 24} fontSize={10.5} fill={UI.muted} textAnchor="middle" {...label}>
              {s.icon}
            </SvgText>
          </G>
        );
      })}
      {/* CSCA, the entrance exam beside HSK, leaves the trunk at HSK 4 and runs below it. */}
      <Path d={`M${x0} ${ys[3]} C${x0} 284 ${x0 + 20} 300 ${x0 + 60} 300 H322`} stroke={CSCA.color} strokeWidth={9} fill="none" strokeLinecap="round" />
      <SvgText x={112} y={284} fontSize={11.5} fill={CSCA.edge} {...label}>
        {CSCA.name[props.locale]}
      </SvgText>
      {CSCA.sections.map((s, i) => {
        const x = 150 + i * 46;
        return (
          <G key={s.id}>
            <Circle cx={x} cy={300} r={7} fill="#fff" stroke={CSCA.color} strokeWidth={3.5} opacity={s.stops.length ? 1 : 0.55} />
            <SvgText x={x} y={324} fontSize={10.5} fill={UI.muted} textAnchor="middle" fontFamily={FONT.hanzi} fontWeight="800">
              {s.icon}
            </SvgText>
          </G>
        );
      })}
      {ys.map((y, i) => {
        const level = i + 1;
        const here = level === props.hskLevel;
        return (
          <G key={y}>
            <Circle cx={x0} cy={y} r={here ? 11 : 9} fill={here ? HSK_RED : '#fff'} stroke={here ? '#fff' : HSK_RED} strokeWidth={here ? 3 : 4} />
            {here && <Circle cx={x0} cy={y} r={15} fill="none" stroke={HSK_RED} strokeWidth={2} opacity={0.4} />}
            <SvgText x={x0 + 22} y={y + (i === 0 || i === 2 || i === 3 ? 22 : 5)} fontSize={12.5} fill={UI.ink} {...label}>
              {`HSK ${level}`}
            </SvgText>
          </G>
        );
      })}
      <SvgText x={x0 + 14} y={338} fontSize={11} fill={UI.muted} {...label}>
        HSK 5+
      </SvgText>
    </Svg>
  );
}

/** ForkSign stands on the HSK path where a branch line opens, pointing the learner to it. */
export function ForkSign(props: { line: Line; locale: Locale; onPress: () => void }) {
  const copy = props.line.id === LineId.Life ? LINE_COPY.forkLife : props.line.id === LineId.Work ? LINE_COPY.forkWork : LINE_COPY.forkStudy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copy[props.locale]}
      onPress={props.onPress}
      style={({ pressed }) => [styles.fork, { borderColor: props.line.color, backgroundColor: lineSoft(props.line.id, props.line.soft) }, pressed && styles.pressed]}
    >
      <Svg width={34} height={34} viewBox="0 0 34 34">
        <Path d="M10 32V8" stroke={lineInk(props.line.id, props.line.edge)} strokeWidth={3} strokeLinecap="round" />
        <Path d="M10 6h16l5 5-5 5H10z" fill={props.line.color} />
        <Path d="M10 18h-6l-3 4 3 4h6z" fill={lineInk(props.line.id, props.line.edge)} opacity={0.5} />
      </Svg>
      <View style={styles.flex}>
        <Text style={[styles.forkTitle, { color: lineInk(props.line.id, props.line.edge) }]}>{copy[props.locale]}</Text>
        <Text style={styles.forkHint}>{LINE_COPY.forkHint[props.locale]}</Text>
      </View>
    </Pressable>
  );
}

/** stopState says whether a stop is finished, the one to do next, still to do, or not built yet. */
const StopState = { Done: 'done', Next: 'next', Open: 'open', Soon: 'soon' } as const;
type StopState = (typeof StopState)[keyof typeof StopState];

type LineHomeProps = { line: Line; completed: readonly string[]; locale: Locale; onStart: (lesson: Lesson) => void };

/**
 * EarlyNote tells a learner who has not finished the suggested HSK level yet that the line may feel hard.
 * It is a quiet grey note with the line's colour as a dot (Hui 12-18, B4): advice, not a warning.
 */
function EarlyNote(props: { line: Line; completed: readonly string[]; locale: Locale }) {
  if (levelDone(props.line.opensAfter, props.completed)) return null;
  return (
    <View style={styles.early}>
      <View style={[styles.earlyDot, { backgroundColor: props.line.color }]} />
      <Text style={styles.earlyText}>
        {LINE_COPY.early[props.locale]} {props.line.opensAfter}. {LINE_COPY.earlyTail[props.locale]}
      </Text>
    </View>
  );
}

/**
 * LifeTown is the daily-life line's home: a small town of six districts. Each district's scenes are
 * cards; a built scene opens to show its goal and lessons, planned ones say they are coming.
 */
export function LifeTown(props: LineHomeProps) {
  const { line, completed, locale } = props;
  const firstOpen = line.sections.findIndex((s) => s.stops.some((st) => st.unit && !unitDone(st.unit, completed)));
  const [district, setDistrict] = useState(Math.max(0, firstOpen));
  const section = line.sections[district];
  return (
    <View style={styles.flex}>
      <View style={styles.districts}>
        <StationStrip
          color={line.color}
          ink={lineInk(line.id, line.edge)}
          stations={line.sections.map((s, i) => stationOf(s.id, String(i + 1), s.name[locale], [s], completed))}
          selected={district}
          onSelect={setDistrict}
        />
      </View>
      <ScrollView ref={tabScrollRef} key={section.id} contentContainerStyle={styles.scroll}>
        <StationArt line={line} section={section} fallback={<Street section={section} index={district} line={line} />} />
        <EarlyNote line={line} completed={completed} locale={locale} />
        <Stops section={section} {...props} />
      </ScrollView>
    </View>
  );
}

/**
 * StationArt is the picture of the chosen station under the station strip (docs/image-spec.md §2.6). The Kids
 * theme keeps its drawn look: the life line's little street there, and no picture on the other lines.
 */
function StationArt(props: { line: Line; section: LineSection; fallback?: ReactNode }) {
  return <StationBanner artKey={`${props.line.id}-${props.section.id}`} fallback={props.fallback} />;
}

/**
 * StationBanner is a station's 3:1 picture by its file name in assets/art/stations, such as "life-eat" or
 * "hsk-hsk2" for an HSK level. The Kids theme shows the fallback instead (or nothing).
 */
export function StationBanner(props: { artKey: string; fallback?: ReactNode }) {
  const kids = useThemeStyle() === ThemeStyle.Kids;
  const source = STATION_IMAGES[props.artKey];
  if (kids || !source) return props.fallback ?? null;
  return (
    <View style={styles.stationArt}>
      <Image source={source} style={styles.stationArtImage} resizeMode="cover" accessibilityIgnoresInvertColors accessible={false} />
    </View>
  );
}

/** STREET_COLORS gives each district's buildings their own palette. */
const STREET_COLORS = [
  ['#E5534B', '#F2B84B', '#7A5AC8'],
  ['#2E86DE', '#14A08A', '#F2B84B'],
  ['#7A5AC8', '#E5534B', '#2E86DE'],
  ['#F2B84B', '#14A08A', '#E5534B'],
  ['#14A08A', '#2E86DE', '#E5534B'],
  ['#D9822B', '#7A5AC8', '#14A08A'],
] as const;

/** Street draws the district as a row of four little buildings, one per scene, with the scene's name on its sign. */
function Street(props: { section: LineSection; index: number; line: Line }) {
  const colors = STREET_COLORS[props.index % STREET_COLORS.length];
  const heights = [74, 96, 64, 86];
  return (
    <View style={[styles.street, { backgroundColor: lineSoft(props.line.id, props.line.soft) }]}>
      <Svg width="100%" height={128} viewBox="0 0 340 128">
        <Rect x={0} y={112} width={340} height={16} fill={props.line.color} opacity={0.25} />
        {props.section.stops.map((st, i) => {
          const h = heights[i % heights.length];
          const x = 14 + i * 80;
          const c = colors[i % colors.length];
          const built = !!st.unit;
          return (
            <G key={st.id} opacity={built ? 1 : 0.45}>
              <Rect x={x} y={112 - h} width={70} height={h} rx={8} fill={c} />
              <Rect x={x + 8} y={112 - h + 10} width={54} height={18} rx={4} fill="#fff" />
              <SvgText x={x + 35} y={112 - h + 23} fontSize={11} fontWeight="900" fill={COLORS.ink} textAnchor="middle" fontFamily={FONT.hanzi}>
                {built ? st.unit?.emblem : '…'}
              </SvgText>
              <Rect x={x + 24} y={86} width={22} height={26} rx={4} fill="#00000033" />
              <Rect x={x + 8} y={112 - h + 36} width={14} height={12} rx={2} fill="#ffffff88" />
              <Rect x={x + 48} y={112 - h + 36} width={14} height={12} rx={2} fill="#ffffff88" />
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

/** Stops lists a section's stops as cards: built ones open into their lessons, planned ones are greyed. */
function Stops(props: LineHomeProps & { section: LineSection }) {
  const { completed, locale, line } = props;
  const all = line.sections.flatMap((s) => s.stops);
  const next = all.find((st) => st.unit && !unitDone(st.unit, completed));
  const stateOf = (st: LineStop): StopState => {
    if (!st.unit) return StopState.Soon;
    if (unitDone(st.unit, completed)) return StopState.Done;
    return st === next ? StopState.Next : StopState.Open;
  };
  return (
    <View style={styles.stops}>
      {props.section.stops.map((st) => (
        <StopCard key={st.id} stop={st} state={stateOf(st)} index={all.indexOf(st)} {...props} />
      ))}
    </View>
  );
}

/** SceneWordsRow lists the scene words a unit teaches under the amber tag, so learners see up front which words are outside HSK. */
function SceneWordsRow(props: { unit: Unit; locale: Locale }) {
  const words = props.unit.lessons.flatMap((l) => l.teaches).filter((w) => getWord(w).scene);
  if (words.length === 0) return null;
  return (
    <View style={styles.sceneRow}>
      <SceneWordTag locale={props.locale} compact />
      <Text style={styles.sceneWords}>{words.map((w) => getWord(w).hanzi).join(' · ')}</Text>
    </View>
  );
}

/** StopCard is one scene or unit: its title and level, and for built ones the goal and lesson list. */
function StopCard(props: LineHomeProps & { stop: LineStop; state: StopState; index: number }) {
  const { stop, state, locale, line, completed } = props;
  const cardShape = useCardShape();
  const unit = stop.unit;
  const done = unit ? unit.lessons.filter((l) => completed.includes(l.id)).length : 0;
  const soon = state === StopState.Soon;
  const [expanded, setExpanded] = useState(state === StopState.Next);
  // The Kids look draws a unit's lessons as the same trail as the HSK home; the other looks list them.
  const map = useHomeLayout() === HomeLayout.Map;
  const stateOf = (lesson: Lesson): LessonState => {
    if (completed.includes(lesson.id)) return LessonState.Done;
    const first = unit?.lessons.find((l) => !completed.includes(l.id));
    return lesson === first ? LessonState.Current : LessonState.Locked;
  };
  const pressOf = (lesson: Lesson) => (stateOf(lesson) === LessonState.Locked ? undefined : () => props.onStart(lesson));
  return (
    <View style={[styles.stopCard, cardShape, soon && styles.stopSoon]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={stop.title[locale]}
        disabled={soon}
        onPress={() => setExpanded((e) => !e)}
      >
        <UnitHead
          emblem={unit?.emblem ?? '·'}
          title={stop.title[locale]}
          detail={`HSK ${stop.level}${unit ? ` · ${done}/${unit.lessons.length} ${LINE_COPY.lessons[locale]}` : ` · ${LINE_COPY.soon[locale]}`}`}
          tone={soon ? UnitTone.Soon : state === StopState.Done ? UnitTone.Done : UnitTone.Open}
          color={line.color}
          soft={lineSoft(line.id, line.soft)}
          ink={lineInk(line.id, line.edge)}
          right={
            state === StopState.Next && !expanded ? (
              <View style={styles.pill}>
                <Text style={styles.pillText}>{LINE_COPY.start[locale]}</Text>
              </View>
            ) : state === StopState.Done ? (
              <Text style={styles.tick}>✓</Text>
            ) : undefined
          }
        />
      </Pressable>
      {unit && expanded && (
        <View style={styles.stopBody}>
          {unit.goal && <UnitGoal label={LINE_COPY.goal[locale]} text={unit.goal[locale]} />}
          <SceneWordsRow unit={unit} locale={locale} />
          {map ? (
            <LessonTrail unit={unit} index={props.index} done={done} locale={locale} stateOf={stateOf} pressOf={pressOf} />
          ) : (
            <View style={styles.timeline}>
              {unit.lessons.map((lesson, i) => (
                <LessonStep
                  key={lesson.id}
                  lesson={lesson}
                  number={i + 1}
                  last={i === unit.lessons.length - 1}
                  locale={locale}
                  state={stateOf(lesson)}
                  onPress={pressOf(lesson)}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/**
 * WorkTower is the work line's home: Dewi's company as an office tower. Each floor is a stage of her
 * career (first job, job hunt, on the job); the chosen floor's units are listed below the tower.
 */
export function WorkTower(props: LineHomeProps) {
  const { line, completed, locale } = props;
  const firstOpen = line.sections.findIndex((s) => s.stops.some((st) => st.unit && !unitDone(st.unit, completed)));
  const [floor, setFloor] = useState(Math.max(0, firstOpen));
  const section = line.sections[floor];
  const floors = line.sections.filter((s) => !s.pack);
  const packs = line.sections.filter((s) => s.pack);
  const stations = floors.map((s) => stationOf(s.id, s.icon, s.name[locale], [s], completed));
  if (packs.length > 0) stations.push(stationOf('packs', String(floors.length + 1), LINE_COPY.packs[locale], packs, completed));
  const openPacks = () => setFloor(line.sections.indexOf(packs[Math.max(0, packs.findIndex((s) => s.stops.some((st) => st.unit && !unitDone(st.unit, completed))))]));
  return (
    <ScrollView ref={tabScrollRef} contentContainerStyle={styles.scroll}>
      {/* A role pack follows someone else, such as Adi at the Sulawesi factory, so the story line names them. */}
      <Text style={styles.story}>{section.pack ? section.pack.hint[locale] : LINE_COPY.workStory[locale]}</Text>
      <StationStrip
        color={line.color}
        ink={lineInk(line.id, line.edge)}
        stations={stations}
        selected={section.pack ? floors.length : floors.indexOf(section)}
        onSelect={(i) => (i < floors.length ? setFloor(line.sections.indexOf(floors[i])) : openPacks())}
      />
      {section.pack && (
        <View style={styles.packGrid}>
          {packs.map((s) => {
            const i = line.sections.indexOf(s);
            const on = i === floor;
            const built = s.stops.some((st) => st.unit);
            const finished = stopsDone({ ...line, sections: [s] }, completed);
            return (
              <Pressable
                key={s.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={s.name[locale]}
                onPress={() => setFloor(i)}
                style={[styles.pack, on && { backgroundColor: lineSoft(line.id, line.soft), borderColor: line.color }]}
              >
                <View style={[styles.packBadge, { backgroundColor: on ? line.color : built ? lineSoft(line.id, line.soft) : UI.locked }]}>
                  <Text style={[styles.packBadgeText, !on && { color: built ? lineInk(line.id, line.edge) : UI.muted }]}>{s.icon}</Text>
                </View>
                <Text style={styles.packName} numberOfLines={2}>
                  {s.name[locale]}
                </Text>
                <Text style={styles.packDetail}>{built ? `${finished}/${s.stops.length}` : LINE_COPY.soon[locale]}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <StationArt line={line} section={section} />
      <EarlyNote line={line} completed={completed} locale={locale} />
      <Stops section={section} {...props} />
    </ScrollView>
  );
}

/**
 * CampusMap is the study line's home: Haichuan University seen from above. Each place on the map is
 * a section of the line (applying at the gate, the first month in the residence, classes, academic
 * Chinese in the library, CSCA prep in the exam hall); the chosen place's units are listed below.
 */
export function CampusMap(props: LineHomeProps & { onExplore: () => void; onCsca: () => void }) {
  const { line, completed, locale } = props;
  const firstOpen = line.sections.findIndex((s) => s.stops.some((st) => st.unit && !unitDone(st.unit, completed)));
  const [place, setPlace] = useState(Math.max(0, firstOpen));
  const section = line.sections[place];
  return (
    <ScrollView ref={tabScrollRef} contentContainerStyle={styles.scroll}>
      <Text style={styles.story}>{LINE_COPY.studyStory[locale]}</Text>
      <StationStrip
        color={line.color}
        ink={lineInk(line.id, line.edge)}
        stations={line.sections.map((sec) => stationOf(sec.id, sec.icon, sec.name[locale], [sec], completed))}
        selected={place}
        onSelect={setPlace}
      />
      <StationArt line={line} section={section} />
      <EarlyNote line={line} completed={completed} locale={locale} />
      <Stops section={section} {...props} />
      <CscaLink locale={locale} onPress={props.onCsca} />
      <ExploreLink line={line} locale={locale} onPress={props.onExplore} />
    </ScrollView>
  );
}

/** stationOf sums a group of sections into one station, so a floor of role packs shows as a single stop. */
const stationOf = (key: string, mark: string, name: string, sections: readonly LineSection[], completed: readonly string[]): Station => {
  const built = sections.flatMap((s) => s.stops).filter((st) => st.unit);
  return { key, mark, name, done: built.filter((st) => st.unit && unitDone(st.unit, completed)).length, total: built.length };
};

/** CscaLink points the campus home to the CSCA line, where the entrance test is prepared. */
function CscaLink(props: { locale: Locale; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={props.onPress}
      style={({ pressed }) => [styles.explore, { borderColor: CSCA.color }, pressed && styles.pressed]}
    >
      <Text style={styles.exploreTitle}>{LINE_COPY.cscaLink[props.locale]}</Text>
      <Text style={[styles.exploreLink, { color: lineInk(CSCA.id, CSCA.edge) }]}>{LINE_COPY.cscaOpen[props.locale]} →</Text>
    </Pressable>
  );
}

/**
 * ExamHall is the CSCA line's home: the test's four subjects as tabs. A built subject shows its
 * units; the others say what the paper looks like and that practice is on its way.
 */
export function ExamHall(props: LineHomeProps) {
  const { line, completed, locale } = props;
  const [subject, setSubject] = useState(0);
  const section = line.sections[subject];
  const built = section.stops.length > 0;
  return (
    <ScrollView ref={tabScrollRef} contentContainerStyle={styles.scroll}>
      <View style={styles.subjects} accessibilityRole="tablist">
        {line.sections.map((s, i) => {
          const on = i === subject;
          const units = s.stops.filter((st) => st.unit);
          const finished = units.filter((st) => st.unit && unitDone(st.unit, completed)).length;
          const progress = units.length > 0 ? `${finished}/${units.length}` : LINE_COPY.soon[locale];
          return (
            <Pressable
              key={s.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${s.name[locale]}, ${progress}`}
              onPress={() => setSubject(i)}
              style={({ pressed }) => [styles.subject, { borderColor: on ? line.color : UI.line }, on && { backgroundColor: lineSoft(line.id, line.soft) }, pressed && styles.pressed]}
            >
              <Text style={[styles.subjectGlyph, { color: on ? lineInk(line.id, line.edge) : UI.muted }]}>{s.icon}</Text>
              <Text numberOfLines={1} style={[styles.tabText, on && { color: lineInk(line.id, line.edge) }]}>
                {s.name[locale]}
              </Text>
              <Text style={styles.packDetail}>{progress}</Text>
            </Pressable>
          );
        })}
      </View>
      <StationArt line={line} section={section} />
      <EarlyNote line={line} completed={completed} locale={locale} />
      {built ? (
        <Stops section={section} {...props} />
      ) : (
        <View style={[styles.examSoon, { borderColor: line.color }]}>
          <Text style={[styles.examSoonGlyph, { color: line.color }]}>{section.icon}</Text>
          <Text style={styles.exploreTitle}>{LINE_COPY.soon[locale]}</Text>
          <Text style={styles.examNote}>{LINE_COPY.cscaSoon[locale]}</Text>
        </View>
      )}
    </ScrollView>
  );
}

/**
 * ExploreLink is the campus home's one line pointing to Explore's Study in China, where the
 * scholarship check, UPER's advice and the study library live, so Learn stays about lessons.
 */
function ExploreLink(props: { line: Line; locale: Locale; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={props.onPress}
      style={({ pressed }) => [styles.explore, { borderColor: props.line.color }, pressed && styles.pressed]}
    >
      <Text style={styles.exploreTitle}>{LINE_COPY.exploreTitle[props.locale]}</Text>
      <Text style={[styles.exploreLink, { color: lineInk(props.line.id, props.line.edge) }]}>{LINE_COPY.exploreLink[props.locale]} {EXPLORE_LABEL[props.locale]} →</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  explore: { marginTop: 18, borderRadius: RADIUS.lg, borderWidth: 1.5, borderStyle: 'dashed', padding: SPACE.md, gap: SPACE.xxs },
  exploreTitle: { fontSize: 14, fontWeight: '700', color: UI.ink },
  exploreLink: { fontSize: 14, fontWeight: '800' },
  pressed: { opacity: 0.85 },
  switchWrap: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: SPACE.xs, backgroundColor: UI.bg },
  segmentDot: { width: 9, height: 9, borderRadius: 5 },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: UI.line,
    borderRadius: RADIUS.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: UI.surface,
  },
  mapButtonText: { fontSize: 13, fontWeight: '800', color: UI.ink },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20 },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: SCRIM },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '88%',
    backgroundColor: UI.sheet,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: 18,
  },
  grab: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: UI.lineEdge, marginBottom: SPACE.md },
  sheetTitle: { fontSize: 22, fontWeight: '900' },
  slogan: { fontFamily: FONT.hanzi, fontSize: 15, fontWeight: '700', color: HSK_RED, marginTop: SPACE.xs },
  sloganGloss: { fontFamily: FONT.ui, fontSize: 13, fontWeight: '700', color: UI.muted },
  sheetHint: { fontSize: 13, color: UI.muted, marginTop: SPACE.xxs, marginBottom: 6 },
  sheetScroll: { paddingBottom: 28, gap: 10 },
  lineCard: {
    flexDirection: 'row',
    gap: SPACE.md,
    borderWidth: 1.5,
    borderColor: UI.line,
    borderRadius: RADIUS.lg,
    padding: SPACE.md,
    backgroundColor: UI.surface,
  },
  lineBar: { width: 6, borderRadius: 3 },
  lineName: { fontSize: 15, fontWeight: '800' },
  lineTagline: { fontSize: 13, color: UI.muted, marginTop: 1 },
  lineStatus: { fontSize: 13, fontWeight: '800', marginTop: 5 },
  fork: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, borderWidth: 1.5, borderRadius: RADIUS.lg, padding: SPACE.md, marginTop: SPACE.sm, marginBottom: SPACE.sm },
  forkTitle: { fontSize: 15, fontWeight: '800' },
  forkHint: { fontSize: 13, color: UI.muted, marginTop: 1 },
  districts: { paddingHorizontal: SPACE.sm, paddingBottom: 10, borderBottomWidth: 1.5, borderBottomColor: UI.line },
  tabText: { fontSize: 11, fontWeight: '800', color: UI.muted },
  street: { borderRadius: RADIUS.xl, overflow: 'hidden', paddingTop: 6 },
  scroll: { padding: SPACE.lg, paddingBottom: 48, gap: SPACE.md },
  early: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, paddingVertical: 9, backgroundColor: UI.line },
  earlyDot: { width: 8, height: 8, borderRadius: RADIUS.pill },
  earlyText: { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 18, color: UI.ink },
  stops: { gap: 10 },
  stopCard: { borderWidth: 1.5, borderColor: UI.line, borderRadius: RADIUS.lg, backgroundColor: UI.surface, overflow: 'hidden' },
  stopSoon: { backgroundColor: 'transparent' },
  tick: { fontSize: 20, fontWeight: '900', color: UI.primaryInk },
  // Start is the app's one primary action on every line; the line colour stays on the station strip (rule G2).
  pill: { borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, paddingVertical: 7, backgroundColor: UI.primary },
  pillText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  timeline: { marginTop: SPACE.xs },
  stopBody: { paddingHorizontal: SPACE.md, paddingBottom: SPACE.md, gap: SPACE.sm },
  stationArt: { alignSelf: 'stretch', aspectRatio: 3, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: UI.locked },
  // The image takes the frame's size, not the file's 720×240, so it scales down instead of overflowing.
  stationArtImage: { width: '100%', height: '100%' },
  sceneRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: SPACE.sm, paddingHorizontal: SPACE.xxs },
  sceneWords: { fontFamily: FONT.hanzi, fontSize: 15, fontWeight: '800', color: SCENE_INK.ink },
  story: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: UI.muted },
  subjects: { flexDirection: 'row', gap: SPACE.sm },
  subject: { flex: 1, alignItems: 'center', gap: SPACE.xxs, borderWidth: 1.5, borderRadius: RADIUS.lg, paddingVertical: 10, backgroundColor: UI.surface },
  subjectGlyph: { fontSize: 22, fontWeight: '900', fontFamily: FONT.hanzi },
  examNote: { fontSize: 13, color: UI.muted, lineHeight: 17 },
  examSoon: { alignItems: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: RADIUS.lg, padding: SPACE.xxl },
  examSoonGlyph: { fontSize: 44, fontWeight: '900', fontFamily: FONT.hanzi },
  packGrid: { flexDirection: 'row', gap: 6 },
  pack: { flex: 1, borderWidth: 1.5, borderColor: UI.line, borderRadius: RADIUS.md, paddingVertical: SPACE.sm, paddingHorizontal: 6, gap: SPACE.xs, backgroundColor: UI.surface },
  packBadge: { width: 26, height: 26, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  packBadgeText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  packName: { fontSize: 11, fontWeight: '800', lineHeight: 15, letterSpacing: -0.2 },
  packDetail: { fontSize: 11, color: UI.muted },
});
