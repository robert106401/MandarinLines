import { useState } from 'react';
import { EventName, LevelArea } from '../analytics/events';
import { usageData } from '../analytics/usageData';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { tabScrollRef } from '../components/tabScroll';
import { levelTint, themeOf } from '../components/levelTheme';
import { Tab } from '../components/TabBar';
import { TabIntro } from '../components/TabIntro';
import { ShelfTab } from '../components/ShelfControls';
import { Text } from '../components/Text';
import { Button, ButtonTone, Press3D, ScreenHeader } from '../components/ui';
import { AboutButton } from '../components/AboutButton';
import { useThemeStyle } from '../appearance/store';
import { COURSE } from '../content/course';
import { CSCA } from '../content/lines';
import { Locale, type HskLevel } from '../content/types';
import { CSCA_PAPERS, CSCA_SUBJECTS, cscaPapersOf } from '../exam/csca/papers';
import { CSCA_RIGHT, cscaPaperTitle, ct } from '../exam/csca/strings';
import { CscaSource, CscaSubject, type CscaPaper } from '../exam/csca/types';
import { AttemptsLine } from '../exam/AttemptHistory';
import { hasExams, papersOf } from '../exam/papers';
import { EXAM_SPECS } from '../exam/spec';
import { CrowdLine, useCrowdAverage } from '../exam/CrowdLine';
import { et, sectionName } from '../exam/strings';
import type { ExamPaper } from '../exam/types';
import { unitPassed, type CourseProgress } from '../state/course';
import type { ExamAttempt, Progress } from '../state/progress';
import { COLORS, SCRIM, UI, FONT, lineSoft, ThemeStyle, RADIUS, SPACE } from '../theme';
import { SourceTag } from './CscaExamScreen';

/** LEVELS lists the HSK levels the course covers; each gets a shelf, with or without papers yet. */
const LEVELS: readonly HskLevel[] = [...new Set(COURSE.map((u) => u.level))];

/** CSCA_SHELF names the CSCA shelf, which sits after the HSK levels. */
export const CSCA_SHELF = 'csca' as const;

/** ExamShelf is one tab of the exams screen: an HSK level, or CSCA. */
export type ExamShelf = HskLevel | typeof CSCA_SHELF;

type Props = {
  locale: Locale;
  exams: Progress['exams'];
  /** course is the learner's place in the course, for each level's units-done line. */
  course: CourseProgress;
  /** shelf is the tab to open on: the level of the paper just left, or else the learner's current level. */
  shelf: ExamShelf;
  onStart: (paper: ExamPaper) => void;
  onStartCsca: (paper: CscaPaper) => void;
};

/**
 * ExamsScreen is the mock-exam section, kept apart from the course path. A tab row picks
 * one HSK level (or CSCA) at a time, so the learner sees that level's format and its
 * papers on one screen instead of scrolling through every level.
 */
export function ExamsScreen(props: Props) {
  const [shelf, setShelf] = useState<ExamShelf>(props.shelf);
  const showShelf = (next: ExamShelf) => {
    // CSCA is counted as level 0, so the dashboard can tell it from the HSK levels.
    usageData.track({ name: EventName.LevelView, item: LevelArea.Exams, value: next === CSCA_SHELF ? 0 : next });
    setShelf(next);
  };
  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={et(props.locale, 'mockExams')}
        subtitle={shelf === CSCA_SHELF ? ct(props.locale, 'shelfShort') : et(props.locale, 'mockExamsShort')}
        about={
          <AboutButton
            locale={props.locale}
            title={shelf === CSCA_SHELF ? 'CSCA' : et(props.locale, 'mockExams')}
            text={shelf === CSCA_SHELF ? ct(props.locale, 'shelfHint') : et(props.locale, 'mockExamsHint')}
          />
        }
      />
      <TabIntro tab={Tab.Exams} locale={props.locale} />
      <ShelfTabs selected={shelf} exams={props.exams} locale={props.locale} onSelect={showShelf} />
      <ScrollView ref={tabScrollRef} contentContainerStyle={styles.body}>
        {shelf === CSCA_SHELF ? (
          <CscaExams locale={props.locale} exams={props.exams} onStart={props.onStartCsca} />
        ) : (
          <LevelExams key={shelf} level={shelf} locale={props.locale} course={props.course} exams={props.exams} onStart={props.onStart} />
        )}
      </ScrollView>
    </View>
  );
}

/**
 * ShelfTabs is the HSK 1–6 · CSCA switch; each tab counts the papers taken out of those offered. The refined
 * look uses the shared ShelfTab, as Words and Grammar do; the Kids look keeps its level-coloured blocks.
 */
function ShelfTabs(props: { selected: ExamShelf; exams: Progress['exams']; locale: Locale; onSelect: (shelf: ExamShelf) => void }) {
  const refined = useThemeStyle() === ThemeStyle.Refined;
  const shelves: readonly ExamShelf[] = [...LEVELS, CSCA_SHELF];
  return (
    <View style={styles.tabs} accessibilityRole="tablist">
      {shelves.map((s) => {
        const on = s === props.selected;
        const label = s === CSCA_SHELF ? 'CSCA' : `HSK ${s}`;
        const papers = s === CSCA_SHELF ? CSCA_PAPERS : papersOf(s);
        const taken = papers.filter((p) => (props.exams[p.id] ?? []).length > 0).length;
        const count = papers.length === 0 ? et(props.locale, 'soon') : `${taken}/${papers.length}`;
        if (refined) return <ShelfTab key={s} name={label} note={count} on={on} fit onPress={() => props.onSelect(s)} />;
        const colors = s === CSCA_SHELF ? { bg: CSCA.color, edge: CSCA.edge } : themeOf(s);
        return (
          <Pressable
            key={s}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            onPress={() => props.onSelect(s)}
            style={[styles.tab, { borderColor: on ? colors.edge : UI.line, backgroundColor: on ? colors.bg : UI.surface }]}
          >
            <Text numberOfLines={1} style={[styles.tabText, { color: on ? '#fff' : colors.edge }]}>
              {label}
            </Text>
            <Text numberOfLines={1} style={[styles.tabCount, { color: on ? '#fff' : UI.muted }]}>
              {count}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** LevelExams is one level's shelf: how far the learner is in that level's course, then a card per paper. */
function LevelExams(props: { level: HskLevel; locale: Locale; course: CourseProgress; exams: Progress['exams']; onStart: (paper: ExamPaper) => void }) {
  if (!hasExams(props.level)) return <Text style={styles.soonLine}>{et(props.locale, 'comingSoon')}</Text>;
  const units = COURSE.filter((u) => u.level === props.level);
  const passed = units.filter((u) => unitPassed(props.course, u)).length;
  const papers = papersOf(props.level);
  // Only the next paper not taken yet has the green Start; the others are quiet (Hui 12-18, G1).
  const next = papers.find((p) => (props.exams[p.id] ?? []).length === 0)?.id;
  return (
    <View style={styles.shelf}>
      <Text style={styles.levelLine}>{et(props.locale, 'courseUnits', { done: passed, total: units.length })}</Text>
      {papers.map((paper) => (
        <PaperCard
          key={paper.id}
          paper={paper}
          locale={props.locale}
          attempts={props.exams[paper.id] ?? []}
          next={paper.id === next}
          onStart={props.onStart}
        />
      ))}
    </View>
  );
}

/**
 * CscaExams is the CSCA shelf: the four tests in CSC's order, each with the real test's length
 * and its practice papers. A subject without papers yet says so in one quiet line.
 */
function CscaExams(props: { locale: Locale; exams: Progress['exams']; onStart: (paper: CscaPaper) => void }) {
  const { locale } = props;
  // One green Start on the whole shelf: the first paper, in CSC's order, not taken yet (Hui 12-18, G1).
  const next = Object.values(CscaSubject)
    .flatMap((subject) => cscaPapersOf(subject))
    .find((p) => (props.exams[p.id] ?? []).length === 0)?.id;
  return (
    <View style={styles.shelf}>
      {Object.values(CscaSubject).map((subject) => {
        const info = CSCA_SUBJECTS[subject];
        const papers = cscaPapersOf(subject);
        return (
          <View key={subject} style={styles.cscaGroup}>
            <View style={styles.cscaHead}>
              <View style={styles.flex}>
                <Text style={styles.paperName}>
                  {info.zh} <Text style={styles.meta}>{info.name[locale]}</Text>
                </Text>
                <Text style={styles.meta}>{ct(locale, 'realSize', { q: info.questions, m: info.minutes })}</Text>
              </View>
            </View>
            {papers.length === 0 && <Text style={styles.soonLine}>{ct(locale, 'chineseSoon')}</Text>}
            {papers.map((paper) => (
              <CscaPaperCard key={paper.id} paper={paper} locale={locale} attempts={props.exams[paper.id] ?? []} next={paper.id === next} onStart={props.onStart} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

/**
 * CscaPaperCard is one CSCA paper, laid out like an HSK paper card (Hui, 12-17): its name and
 * whose questions it holds, its length, how many took it, Start, and once taken the record line.
 */
function CscaPaperCard(props: { paper: CscaPaper; locale: Locale; attempts: readonly ExamAttempt[]; next: boolean; onStart: (paper: CscaPaper) => void }) {
  const { paper, locale, attempts } = props;
  const refined = useThemeStyle() === ThemeStyle.Refined;
  const official = paper.source === CscaSource.OfficialSample;
  const title = official ? ct(locale, 'sampleTitle') : ct(locale, 'practiceTitle', { n: Number(/set(\d+)$/.exec(paper.id)?.[1] ?? 1) });
  const max = paper.questions.length;
  const average = useCrowdAverage(paper.id);
  return (
    <View style={styles.paper}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.paperName}>
              {title}
            </Text>
            <SourceTag paper={paper} locale={locale} short />
          </View>
          <Text style={styles.meta}>{ct(locale, 'paperSize', { q: max, m: paper.minutes })}</Text>
          <CrowdLine paperId={paper.id} locale={locale} />
        </View>
        <Press3D
          label={`${et(locale, 'startPaper')} ${CSCA_SUBJECTS[paper.subject].name[locale]} · ${title}`}
          onPress={() => props.onStart(paper)}
          bg={refined ? (props.next ? UI.primary : UI.surface) : CSCA.color}
          edge={refined ? (props.next ? UI.primaryEdge : UI.line) : CSCA.edge}
          radius={refined ? undefined : 14}
        >
          <Text style={[styles.start, refined && !props.next && styles.startQuiet]}>{attempts.length > 0 ? et(locale, 'retake') : et(locale, 'startPaper')}</Text>
        </Press3D>
      </View>
      {attempts.length > 0 && (
        <AttemptsLine
          title={cscaPaperTitle(paper)}
          attempts={attempts}
          parts={[{ name: CSCA_RIGHT, max }]}
          colors={{ fill: CSCA.color, track: lineSoft(CSCA.id, CSCA.soft) }}
          average={average}
          locale={locale}
        />
      )}
    </View>
  );
}

/**
 * PaperCard is one paper: its name and Start, a bar of its sections sized by question count
 * (with the best attempt's score in each once there is one), and the learner's record.
 */
function PaperCard(props: { paper: ExamPaper; locale: Locale; attempts: readonly ExamAttempt[]; next: boolean; onStart: (paper: ExamPaper) => void }) {
  const { paper, locale, attempts } = props;
  const spec = EXAM_SPECS[paper.level];
  const theme = themeOf(paper.level);
  const refined = useThemeStyle() === ThemeStyle.Refined;
  const best = attempts.reduce<ExamAttempt | null>((b, a) => (!b || a.total > b.total ? a : b), null);
  const average = useCrowdAverage(paper.id);
  return (
    <View style={styles.paper}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            <Text style={styles.paperName}>
              {et(locale, 'set')} {paper.set}
            </Text>
          </View>
          <Text style={styles.meta}>
            {et(locale, 'paperSize', {
              q: spec.questions,
              m: spec.totalMinutes,
            })}
          </Text>
          <CrowdLine paperId={paper.id} locale={locale} />
        </View>
        <Press3D
          label={`${et(locale, 'startPaper')} ${et(locale, 'set')} ${paper.set}`}
          onPress={() => props.onStart(paper)}
          bg={refined ? (props.next ? UI.primary : UI.surface) : theme.bg}
          edge={refined ? (props.next ? UI.primaryEdge : UI.line) : theme.edge}
          radius={refined ? undefined : 14}
        >
          <Text style={[styles.start, refined && !props.next && styles.startQuiet]}>{best ? et(locale, 'retake') : et(locale, 'startPaper')}</Text>
        </Press3D>
      </View>
      <View style={styles.sections}>
        {spec.sections.map((s) => {
          const name = sectionName(s.kind, paper.level);
          const count = s.parts.reduce((n, p) => n + p.count, 0);
          return (
            <View key={s.kind} style={styles.section}>
              <Text numberOfLines={1} style={styles.sectionName}>
                {name.zh} <Text style={styles.sectionGloss}>{name.gloss[locale]}</Text>
              </Text>
              <Text numberOfLines={1} style={styles.sectionMeta}>
                {et(locale, 'sectionSize', { q: count, m: s.minutes })}
              </Text>
            </View>
          );
        })}
      </View>
      {attempts.length > 0 && (
        <AttemptsLine
          title={`HSK ${paper.level} · ${et(locale, 'set')} ${paper.set}`}
          attempts={attempts}
          parts={spec.sections.map((s) => ({ name: sectionName(s.kind, paper.level).zh, max: 100 }))}
          colors={{ fill: theme.bg, track: levelTint(paper.level) }}
          average={average}
          locale={locale}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  tabs: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.xs,
    paddingBottom: 10,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingVertical: 6,
    paddingHorizontal: 1,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  tabText: { fontSize: 13, fontWeight: '700', letterSpacing: -0.3 },
  tabCount: { fontSize: 11, fontWeight: '600' },
  body: { padding: SPACE.lg, paddingTop: SPACE.xxs, paddingBottom: 40 },
  shelf: { gap: 14 },
  levelLine: {
    fontSize: 13,
    color: UI.muted,
    fontWeight: '500',
    paddingHorizontal: SPACE.xxs,
  },
  sections: { flexDirection: 'row', gap: SPACE.sm },
  section: { flex: 1, gap: 3, minWidth: 0 },
  sectionTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  sectionFill: { height: '100%', borderRadius: 3 },
  sectionName: {
    fontSize: 13,
    fontWeight: '700',
    color: UI.ink,
    fontFamily: FONT.hanzi,
  },
  sectionGloss: {
    fontSize: 11,
    fontWeight: '500',
    color: UI.muted,
    fontFamily: FONT.ui,
  },
  sectionMeta: { fontSize: 11, color: UI.muted, fontWeight: '500' },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: SPACE.sm, rowGap: SPACE.xs },
  soonLine: {
    fontSize: 14,
    fontWeight: '500',
    color: UI.muted,
    paddingVertical: SPACE.xs,
  },
  paper: {
    backgroundColor: UI.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: UI.line,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.lg,
    gap: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  paperName: { fontSize: 17, fontWeight: '700', color: UI.ink },
  meta: { fontSize: 13, color: UI.muted, fontWeight: '500' },
  start: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  startQuiet: { color: UI.ink },
  best: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bestText: { fontSize: 14, fontWeight: '700', color: UI.goldInk },
  scores: { gap: 18 },
  lastText: { fontSize: 14, fontWeight: '700', color: UI.ink },
  historyLink: { fontSize: 13, fontWeight: '700', color: UI.muted },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  dim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: SCRIM },
  sheet: {
    backgroundColor: UI.sheet,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SPACE.xl,
    paddingTop: 10,
    paddingBottom: 18,
    gap: SPACE.md,
    width: '100%',
    maxWidth: 520,
    maxHeight: '80%',
    alignSelf: 'center',
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: UI.lineEdge, alignSelf: 'center' },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: UI.ink },
  sheetList: { gap: SPACE.md },
  attempt: { backgroundColor: UI.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: UI.line, paddingHorizontal: SPACE.lg, paddingVertical: 14, gap: 10 },
  attemptHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateRight: { textAlign: 'right' },
  attemptTotal: { fontSize: 17, fontWeight: '700', color: UI.ink },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: UI.line,
    paddingTop: 10,
    gap: 10,
  },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  scoreText: { fontSize: 13, fontWeight: '700', color: UI.ink },
  cscaGroup: { gap: SPACE.sm },
  cscaHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: SPACE.xs },
});
