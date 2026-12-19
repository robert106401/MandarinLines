import { memo, useDeferredValue, useRef, useState } from 'react';
import { EventName, LevelArea } from '../analytics/events';
import { usageData } from '../analytics/usageData';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
import { tabScrollRef } from '../components/tabScroll';
import Svg, { Path } from 'react-native-svg';
import { FlipText, flipDirection } from '../components/FlipText';
import { Text } from '../components/Text';
import { Coin, Flame, useCardShape } from '../components/ui';
import { COURSE, unitNumber } from '../content/course';
import { Locale, type Gloss, type HskLevel, type Lesson, type Unit } from '../content/types';
import { themeOf } from '../components/levelTheme';
import { t } from '../i18n';
import type { Progress } from '../state/progress';
import { COLORS, lineInk, lineSoft, UI, FONT, RADIUS, SPACE } from '../theme';
import { useHomeLayout } from '../appearance/store';
import { HomeLayout } from '../appearance/themes';
import { CSCA, HSK_INK, HSK_RED, HSK_SOFT, LIFE, LineId, STUDY, WORK } from '../content/lines';
import { UnitGoal, UnitHead, UnitTone } from '../components/UnitHead';
import { STAGES } from '../content/stages';
import { currentLesson, currentLevel, currentStageIndex, LessonState, lessonState, levelPassed, passedLessons, unitFinished, unitPassed, unitsToSkip } from '../state/course';
import { JumpSheet } from './placement/JumpSheet';
import { pt } from './placement/copy';
import { at } from '../account/strings';
import { AccountAvatar } from './account/AccountAvatar';
import { CampusMap, colorOf, ExamHall, StationBanner, ForkSign, levelDone, LifeTown, LINE_COPY, LineMap, LineSwitch, MapButton, WorkTower } from './lines/LineHome';
import { StationStrip } from '../components/StationStrip';
import { Tab } from '../components/TabBar';
import { TabIntro } from '../components/TabIntro';
import { LessonTrail, TRAIL_NODE_CENTER, TRAIL_ROW } from '../components/LessonTrail';
import { Arrival, LessonStep, STEP, STEP_CARD } from '../components/LessonStep';

/** NodeState is a lesson stop's look; it is the lesson's place in the course (done, tested out, next, locked). */
const NodeState = LessonState;
type NodeState = LessonState;


/** LEVEL_NAMES describes each HSK level in the learner's language. */
const LEVEL_NAMES: Record<number, Gloss> = {
  1: { en: 'Starter', id: 'Pemula' },
  2: { en: 'Elementary', id: 'Dasar' },
  3: { en: 'Intermediate', id: 'Menengah' },
  4: { en: 'Upper intermediate', id: 'Menengah atas' },
  5: { en: 'Advanced', id: 'Mahir' },
  6: { en: 'Upper advanced', id: 'Mahir atas' },
};

/** LEVEL_COPY holds the home screen's level wording. */
const LEVEL_COPY = {
  nextLevel: { en: 'Next level', id: 'Level berikutnya' },
} satisfies Record<string, Gloss>;

/** LEVELS lists the HSK levels the course covers, in order. */
const LEVELS: readonly HskLevel[] = [...new Set(COURSE.map((u) => u.level))];



/** GEOMETRY is where each layout puts its lesson stops, for centring the current one on screen. */
const GEOMETRY: Record<HomeLayout, { row: number; center: number }> = {
  map: { row: TRAIL_ROW, center: TRAIL_NODE_CENTER },
  list: { row: STEP, center: STEP_CARD / 2 },
};

/**
 * CurrentStopLayout collects the measurements needed to centre the current lesson:
 * the viewport height, the unit's offset in the scroll content and the path's offset in the unit.
 */
type CurrentStopLayout = { key?: string; viewport?: number; unitY?: number; pathY?: number; done: boolean };

type Props = {
  progress: Progress;
  /** arrived is a lesson the learner has just finished for the first time; the path shows the move from its stop to the next. */
  arrived?: string;
  /** streakFrom is the streak before the session just finished; the head turns the streak over from it once. */
  streakFrom?: number;
  onLine: (line: LineId) => void;
  onStart: (lesson: Lesson) => void;
  /** onExplore opens the Explore tab, where the study line's courses and partner help live. */
  onExplore: () => void;
  /** onJumpTest starts a jump test to the start of a stage, once the learner has read what it involves. */
  onJumpTest: (stage: number) => void;
  /** onMe opens the Me page from the avatar and stats at the head of the screen; left out when accounts are off and there is no Me. */
  onMe?: () => void;
};

/** shortCount writes a big number in a few characters, such as 12.4k or 12,4 rb, for the narrowest top bar. */
const shortCount = (n: number, locale: Locale): string =>
  n < 10000 ? String(n) : new Intl.NumberFormat(locale === Locale.Id ? 'id-ID' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

/** STREAK_FLIP_DELAY lets the path settle on screen before the streak turns over, so the eye is free to catch it. */
const STREAK_FLIP_DELAY = 450;

/** PathScreen is the home screen: the avatar, streak and XP that lead to Me, then each unit's winding lesson path. */
export function PathScreen(props: Props) {
  const { locale, completed, xp, streak, line, goals } = props.progress;
  const [mapOpen, setMapOpen] = useState(false);
  // On the narrowest phones (320 wide) the top bar tightens so the avatar, stats, map and language switch share one row.
  const narrow = useWindowDimensions().width < 360;
  // The stage a jump test is being offered for; the sheet explaining it shows while this is set.
  const [offer, setOffer] = useState<number | null>(null);
  // Gates such as "past HSK 3" count tested-out units as passed; done counts below do not.
  const passed = passedLessons(props.progress);
  const reached = currentLevel(props.progress);
  const [level, setLevel] = useState<HskLevel>(reached);
  const showLevel = (next: HskLevel) => {
    usageData.track({ name: EventName.LevelView, item: LevelArea.Learn, value: next });
    setLevel(next);
  };
  // The tab lights up at once while the level's path, thousands of views on HSK 4–6, renders behind
  // it at low priority. A tap that comes before it is done drops the half-built path instead of
  // queueing behind it, so quick taps never leave the tabs, the bar or Me waiting.
  // The first render, and the one that switches back to the HSK line, leave the path out too, so opening
  // Learn from the bar answers at once and the path fills in a moment later, still giving way to any tap.
  const shownLevel = useDeferredValue<HskLevel | null>(line === LineId.Hsk ? level : null, null);
  // The arrival plays once: switching level and back shows the path as it now stands.
  const [arrived, setArrived] = useState(props.arrived && completed.includes(props.arrived) ? props.arrived : undefined);

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        {/* The head of the screen is the shortcut to Me: avatar, streak and XP open it together. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={at(locale, 'tabMe')}
          disabled={!props.onMe}
          onPress={props.onMe}
          hitSlop={6}
          style={({ pressed }) => [styles.stats, narrow && styles.statsNarrow, pressed && styles.statsPressed]}
        >
          {props.onMe && <AccountAvatar size={narrow ? 32 : 36} />}
          <View style={styles.stat}>
            <Flame lit={streak.days > 0} size={narrow ? 22 : 26} />
            <FlipText
              from={String(props.streakFrom ?? streak.days)}
              to={String(streak.days)}
              direction={flipDirection(props.streakFrom ?? streak.days, streak.days)}
              delay={STREAK_FLIP_DELAY}
              style={[styles.statText, narrow && styles.statTextNarrow, { color: streak.days > 0 ? COLORS.flame : UI.lockedEdge }]}
            />
          </View>
          <View style={styles.stat}>
            <Coin size={narrow ? 20 : 24} />
            <Text style={[styles.statText, narrow && styles.statTextNarrow, { color: UI.goldInk }]}>{narrow ? shortCount(xp, locale) : xp}</Text>
          </View>
        </Pressable>
        <View style={[styles.topRight, narrow && styles.topRightNarrow]}>
          <MapButton locale={locale} iconOnly={narrow} onPress={() => setMapOpen(true)} />
        </View>
      </View>
      <LineSwitch line={line} goals={goals} locale={locale} onSelect={props.onLine} />

      {line === LineId.Life && <LifeTown line={LIFE} completed={passed} locale={locale} onStart={props.onStart} />}
      {line === LineId.Work && <WorkTower line={WORK} completed={passed} locale={locale} onStart={props.onStart} />}
      {line === LineId.Study && (
        <CampusMap line={STUDY} completed={passed} locale={locale} onStart={props.onStart} onExplore={props.onExplore} onCsca={() => props.onLine(LineId.Csca)} />
      )}
      {line === LineId.Csca && <ExamHall line={CSCA} completed={passed} locale={locale} onStart={props.onStart} />}
      {line === LineId.Hsk && (
      <>
      <LevelStations
        selected={level}
        reached={reached}
        unitsDone={(lv) => COURSE.filter((u) => u.level === lv && unitFinished(props.progress, u)).length}
        unitsSkipped={(lv) => COURSE.filter((u) => u.level === lv && !unitFinished(props.progress, u) && unitPassed(props.progress, u)).length}
        testedOut={(lv) => levelPassed(props.progress, lv)}
        locale={locale}
        onSelect={(next) => {
          setArrived(undefined);
          showLevel(next);
        }}
      />
      <TabIntro tab={Tab.Learn} locale={locale} />

      {shownLevel === null ? (
        <View style={styles.pathSlot} />
      ) : (
      // Until the chosen level's path is ready the old one stays, dimmed and untouchable, so it never passes for the new level.
      <View style={[styles.flexFill, shownLevel !== level && styles.stale]} pointerEvents={shownLevel !== level ? 'none' : 'auto'}>
      <LevelPath
        key={shownLevel}
        level={shownLevel}
        progress={props.progress}
        arrived={arrived}
        onStart={props.onStart}
        onLine={props.onLine}
        onLevel={showLevel}
        onOffer={setOffer}
      />
      </View>
      )}
      </>
      )}

      {offer !== null && (
        <JumpSheet
          target={offer}
          units={unitsToSkip(props.progress, offer)}
          locale={locale}
          onClose={() => setOffer(null)}
          onStart={() => props.onJumpTest(offer)}
        />
      )}

      {mapOpen && (
        <LineMap
          line={line}
          hskLevel={reached}
          completed={passed}
          locale={locale}
          onClose={() => setMapOpen(false)}
          onSelect={(next) => {
            setMapOpen(false);
            props.onLine(next);
          }}
        />
      )}
    </View>
  );
}

/**
 * LevelPath is one HSK level's lessons, unit by unit, scrolled so the current lesson is in view.
 * It is memoised so a tap on a level tab re-renders only the tabs at once; the path follows as a
 * deferred render that the next tap can interrupt.
 */
const LevelPath = memo(function LevelPath(props: {
  level: HskLevel;
  progress: Progress;
  arrived?: string;
  onStart: (lesson: Lesson) => void;
  onLine: (line: LineId) => void;
  onLevel: (level: HskLevel) => void;
  onOffer: (stage: number) => void;
}) {
  const { level, arrived } = props;
  const { locale, completed } = props.progress;
  // The look decides the layout: the trail map for Kids, the outline for the others.
  const homeLayout = useHomeLayout();
  const outline = homeLayout === HomeLayout.List;
  const geo = GEOMETRY[homeLayout];
  const current = currentLesson(props.progress);
  const stateOf = (lesson: Lesson): NodeState => lessonState(props.progress, lesson, current);
  // Gates such as "past HSK 3" count tested-out units as passed; done counts below do not.
  const passed = passedLessons(props.progress);
  const hereStage = currentStageIndex(props.progress);

  // The home screen remounts every time the learner comes back from a lesson, so centring the
  // current stop once its layout is known covers both the first open and the return trip.
  // The scroll view is keyed by the current lesson, so a cloud merge that moves it re-measures and re-centres.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const layout = useRef<CurrentStopLayout>({ done: false });
  const currentId = current?.id;
  const currentUnit = COURSE.findIndex((u) => u.lessons.some((l) => l.id === currentId));
  const currentRow = currentUnit < 0 ? -1 : COURSE[currentUnit].lessons.findIndex((l) => l.id === currentId);
  const currentLevel = COURSE[currentUnit]?.level ?? LEVELS[LEVELS.length - 1];
  // Like the line homes, only the unit holding the current lesson starts open; the rest show just their
  // header, and a tap on any header opens or closes it. This also keeps HSK 4–6 to a few hundred views.
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(currentUnit < 0 ? [] : [COURSE[currentUnit].id]));
  const toggleUnit = (id: string) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const arrivalOf = (lesson: Lesson): Arrival | undefined => {
    if (!arrived) return undefined;
    if (lesson.id === arrived) return Arrival.Left;
    return lesson.id === currentId ? Arrival.Reached : undefined;
  };
  const viewKey = `${level}-${currentId}-${homeLayout}`;
  const centreCurrentStop = (patch: Partial<CurrentStopLayout>) => {
    if (layout.current.key !== viewKey) layout.current = { key: viewKey, done: false };
    const l = Object.assign(layout.current, patch);
    if (l.done || l.viewport === undefined || l.unitY === undefined || l.pathY === undefined) return;
    l.done = true;
    const stopY = l.unitY + l.pathY + currentRow * geo.row + geo.center;
    // Start at the unit's banner when it and the stop (with its title) fit on screen together, so
    // neither the banner nor the end of the previous unit shows half cut off at the top; else centre the stop.
    const bannerTop = l.unitY - 8;
    const fitsWithBanner = stopY + geo.row / 2 - bannerTop <= l.viewport;
    const y = fitsWithBanner ? bannerTop : stopY - l.viewport / 2;
    scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: false });
  };
  const measuredY = (e: LayoutChangeEvent) => e.nativeEvent.layout.y;

  return (
    <ScrollView
      key={viewKey}
      ref={(view) => {
        scrollRef.current = view;
        return tabScrollRef(view);
      }}
      contentContainerStyle={styles.scroll}
      onLayout={(e) => centreCurrentStop({ viewport: e.nativeEvent.layout.height })}
    >
      <View style={styles.levelArt}>
        <StationBanner artKey={`hsk-hsk${level}`} />
      </View>
      {level > currentLevel && <JumpLevelCard level={level} locale={locale} onPress={() => props.onOffer(STAGES.findIndex((s) => s.level === level))} />}
      {COURSE.map((unit, ui) => {
        if (unit.level !== level) return null;
        const stage = STAGES.findIndex((s) => s.units[0] === unit);
        const stageInfo = STAGES[stage];
        const divider = stageInfo && stage > hereStage && stageInfo.number > 1 && (
          <StageDivider key={`d-${unit.id}`} stage={stage} locale={locale} onJump={() => props.onOffer(stage)} />
        );
        const done = unit.lessons.filter((l) => completed.includes(l.id)).length;
        const holdsCurrent = ui === currentUnit;
        // A locked lesson in a later stage opens that stage's jump test, so the lock explains how to get past it.
        const unitStage = STAGES.findIndex((s) => s.units.includes(unit));
        const pressOf = (lesson: Lesson): (() => void) | undefined => {
          if (stateOf(lesson) !== NodeState.Locked) return () => props.onStart(lesson);
          return unitStage > hereStage ? () => props.onOffer(unitStage) : undefined;
        };
        const unitOpen = open.has(unit.id);
        return (
          <View key={unit.id} onLayout={holdsCurrent ? (e) => centreCurrentStop({ unitY: measuredY(e) }) : undefined}>
            {divider}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={unit.title[locale]}
              accessibilityState={{ expanded: unitOpen }}
              onPress={() => toggleUnit(unit.id)}
            >
              <UnitCard
                unit={unit}
                index={ui}
                done={done}
                skipped={props.progress.skipped.includes(unit.id) && done < unit.lessons.length}
                open={unitOpen}
                locale={locale}
              />
            </Pressable>

            {!unitOpen ? null : outline ? (
              <View style={styles.timeline} onLayout={holdsCurrent ? (e) => centreCurrentStop({ pathY: measuredY(e) }) : undefined}>
                {unit.lessons.map((lesson, i) => (
                  <LessonStep
                    key={lesson.id}
                    lesson={lesson}
                    number={i + 1}
                    last={i === unit.lessons.length - 1}
                    locale={locale}
                    state={stateOf(lesson)}
                    arrival={arrivalOf(lesson)}
                    onPress={pressOf(lesson)}
                  />
                ))}
              </View>
            ) : (
              <LessonTrail
                unit={unit}
                index={ui}
                done={done}
                locale={locale}
                stateOf={stateOf}
                pressOf={pressOf}
                onLayout={holdsCurrent ? (e) => centreCurrentStop({ pathY: measuredY(e) }) : undefined}
              />
            )}
          </View>
        );
      })}

      {level === 1 && levelDone(1, passed) && <ForkSign line={LIFE} locale={locale} onPress={() => props.onLine(LineId.Life)} />}
      {level === 3 && levelDone(3, passed) && <ForkSign line={WORK} locale={locale} onPress={() => props.onLine(LineId.Work)} />}
      {level === 4 && levelDone(4, passed) && <ForkSign line={STUDY} locale={locale} onPress={() => props.onLine(LineId.Study)} />}
      <NextLevel level={level} locale={locale} onSelect={props.onLevel} />
      <Text style={styles.note}>{t(locale, 'prototype')}</Text>
    </ScrollView>
  );
});

/**
 * LevelStations switches the home path between HSK levels in every look: the six
 * levels are stations on the HSK line, drawn with the same strip as every other line's stages, in
 * the line's one colour. A level not reached yet is grey; one tested out of says so under its name.
 */
function LevelStations(props: LevelNavProps) {
  const stations = LEVELS.map((lv) => {
    const total = COURSE.filter((u) => u.level === lv).length;
    const done = props.unitsDone(lv) + props.unitsSkipped(lv);
    const skipped = done < total && props.testedOut(lv);
    return {
      key: `hsk-${lv}`,
      mark: String(lv),
      name: `HSK ${lv}`,
      done: skipped ? total : done,
      total,
      locked: lv > props.reached,
      note: skipped ? pt(props.locale, 'skippedTag') : undefined,
    };
  });
  return (
    <View style={styles.levelStations}>
      <StationStrip
        color={colorOf(LineId.Hsk)}
        ink={lineInk(LineId.Hsk, COLORS.redEdge)}
        stations={stations}
        selected={LEVELS.indexOf(props.selected)}
        onSelect={(i) => props.onSelect(LEVELS[i])}
      />
    </View>
  );
}

/** LevelNavProps is what either HSK level navigator needs: where the learner is and how far each level has got. */
type LevelNavProps = {
  selected: HskLevel;
  reached: HskLevel;
  unitsDone: (level: HskLevel) => number;
  /** unitsSkipped counts a level's units tested out of and not studied since; they count toward its progress, shown fainter. */
  unitsSkipped: (level: HskLevel) => number;
  /** testedOut reports a level that is behind the learner, studied or tested out of. */
  testedOut: (level: HskLevel) => boolean;
  locale: Locale;
  onSelect: (level: HskLevel) => void;
};

/** JumpLevelCard heads a level the learner has not reached yet with the offer to test into it. */
function JumpLevelCard(props: { level: HskLevel; locale: Locale; onPress: () => void }) {
  return (
    <View style={styles.jumpCard}>
      <View style={styles.jumpCardText}>
        <Text style={styles.jumpCardTitle}>{pt(props.locale, 'jumpLevelCard', { n: props.level })}</Text>
        <Text style={styles.jumpCardHint}>{pt(props.locale, 'jumpLevelHint')}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={props.onPress} hitSlop={6} style={({ pressed }) => [styles.jumpButton, pressed && { opacity: 0.85 }]}>
        <Text style={styles.jumpButtonText}>{pt(props.locale, 'jumpTest')}</Text>
      </Pressable>
    </View>
  );
}

/** StageDivider marks where a later stage of a level begins, with a "Jump here" test. */
function StageDivider(props: { stage: number; locale: Locale; onJump: () => void }) {
  const s = STAGES[props.stage];
  const first = unitNumber(s.units[0]);
  const last = unitNumber(s.units[s.units.length - 1]);
  return (
    <View style={styles.divider}>
      <Text style={styles.dividerText}>
        {pt(props.locale, 'stage', { n: s.number })} · {t(props.locale, 'unit')} {first}–{last}
      </Text>
      <View style={styles.dividerLine} />
      <Pressable accessibilityRole="button" onPress={props.onJump} style={({ pressed }) => [styles.dividerJump, pressed && { opacity: 0.7 }]}>
        <Text style={styles.dividerJumpText}>{pt(props.locale, 'jumpHere')}</Text>
      </Pressable>
    </View>
  );
}

/** NextLevel closes a level's path with a card that opens the following level, if there is one. */
function NextLevel(props: { level: HskLevel; locale: Locale; onSelect: (level: HskLevel) => void }) {
  const next = LEVELS[LEVELS.indexOf(props.level) + 1];
  if (next === undefined) return null;
  const theme = themeOf(next);
  return (
    <Pressable accessibilityRole="button" onPress={() => props.onSelect(next)} style={[styles.nextUnit, { borderColor: theme.bg }]}>
      <Text style={[styles.nextHanzi, { color: theme.bg }]}>HSK {next}</Text>
      <View style={styles.flexShrink}>
        <Text style={styles.nextLabel}>{LEVEL_COPY.nextLevel[props.locale]}</Text>
        <Text style={[styles.nextTitle, { color: theme.edge }]}>{LEVEL_NAMES[next]?.[props.locale]}</Text>
      </View>
    </Pressable>
  );
}

/**
 * UnitCard is the refined look's unit header, in the same UnitHead as every line's units (Hui 12-18, B2):
 * the emblem in a square, the title, and level, unit number and progress on one line. A closed unit is
 * that one row; the open one adds the same "After this you can" box as the line units, or its scene where
 * the unit has no can-do line yet.
 */
function UnitCard(props: { unit: Unit; index: number; done: number; skipped: boolean; open: boolean; locale: Locale }) {
  const { unit, locale } = props;
  const total = unit.lessons.length;
  const skipped = props.skipped ? ` · ${pt(locale, 'skippedTag')}` : '';
  return (
    <View style={[styles.unitCard, useCardShape()]}>
      <UnitHead
        emblem={unit.emblem}
        title={unit.title[locale]}
        detail={`HSK ${unit.level} · ${t(locale, 'unit')} ${unitNumber(unit) ?? props.index + 1} · ${props.done}/${total}${skipped}`}
        tone={props.done === total ? UnitTone.Done : UnitTone.Open}
        color={HSK_RED}
        soft={lineSoft(LineId.Hsk, HSK_SOFT)}
        ink={lineInk(LineId.Hsk, HSK_INK)}
        right={<UnitChevron open={props.open} color={UI.muted} />}
      />
      {props.open && unit.goal && <UnitGoal label={LINE_COPY.goal[locale]} text={unit.goal[locale]} />}
      {props.open && !unit.goal && <Text style={styles.unitScene}>{unit.scene[locale]}</Text>}
    </View>
  );
}

/** UnitChevron points right on a closed unit header and down on an open one. */
function UnitChevron(props: { open: boolean; color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" style={props.open ? styles.chevronOpen : undefined}>
      <Path d="M9 5l7 7-7 7" stroke={props.color} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  flexFill: { flex: 1 },
  levelArt: { marginBottom: SPACE.md },
  stale: { opacity: 0.35 },
  pathSlot: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  jumpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: 14,
    marginBottom: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: UI.primaryLine,
    backgroundColor: UI.primarySoft,
  },
  jumpCardText: { flex: 1 },
  jumpCardTitle: { fontSize: 15, fontWeight: '700', color: UI.ink },
  jumpCardHint: { fontSize: 13, color: UI.muted, marginTop: SPACE.xxs },
  jumpButton: { borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm, backgroundColor: UI.primary },
  jumpButtonText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, marginBottom: 14 },
  dividerLine: { flex: 1, height: 1, backgroundColor: UI.line },
  dividerText: { fontSize: 13, fontWeight: '700', color: UI.muted },
  dividerJump: { borderRadius: RADIUS.pill, borderWidth: 1, borderColor: UI.primaryLine, backgroundColor: UI.surface, paddingHorizontal: 10, paddingVertical: 5 },
  dividerJumpText: { fontSize: 13, fontWeight: '700', color: UI.primaryInk },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.lg,
    paddingTop: 10,
    backgroundColor: UI.bg,
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  topRightNarrow: { gap: 6 },
  stats: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  statsNarrow: { gap: 7 },
  statsPressed: { opacity: 0.7 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statText: { fontSize: 17, fontWeight: '900' },
  statTextNarrow: { fontSize: 15 },
  scroll: { padding: SPACE.lg, paddingBottom: 48 },
  levelStations: { paddingHorizontal: SPACE.sm, paddingBottom: 10, backgroundColor: UI.bg, borderBottomWidth: 2, borderBottomColor: UI.line },
  flexShrink: { flexShrink: 1 },
  unitCard: { borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: UI.line, backgroundColor: UI.surface, marginBottom: 10, overflow: 'hidden' },
  unitScene: { fontSize: 14, lineHeight: 20, color: UI.muted, paddingHorizontal: SPACE.md, paddingBottom: SPACE.md, marginTop: -SPACE.xs },
  // A small seal in the card's top-right corner: a thin level-coloured frame around the unit's hanzi.
  timeline: { marginTop: 14, marginBottom: 18 },
  chevronOpen: { transform: [{ rotate: '90deg' }] },
  nextUnit: {
    marginTop: SPACE.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.lg,
    padding: 18,
    borderRadius: RADIUS.xxl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: UI.lockedEdge,
  },
  nextHanzi: { fontFamily: FONT.hanzi, fontSize: 30, fontWeight: '900', color: UI.lockedEdge },
  nextLabel: { fontSize: 13, fontWeight: '900', color: UI.muted, letterSpacing: 0.6, textTransform: 'uppercase' },
  nextTitle: { fontSize: 17, fontWeight: '900', color: UI.muted },
  note: { marginTop: 28, textAlign: 'center', color: UI.muted, fontSize: 13 },
});
