import { useRef, useState } from 'react';
import { EventName } from '../analytics/events';
import { usageData } from '../analytics/usageData';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { tabScrollRef } from '../components/tabScroll';
import Animated, { useAnimatedStyle, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useAnimateOnLayout } from '../celebration/effects';
import { EASE_OUT } from '../components/motion';
import { markWordsSeen, newlyLearned } from '../state/wordsSeen';
import { useThemeStyle, useUiPalette } from '../appearance/store';
import { speakChinese } from '../audio';
import { hasPicture, WordPicture } from '../components/pictures';
import { Text } from '../components/Text';
import { Panda } from '../components/characters';
import { Press3D, useCardShape } from '../components/ui';
import type { Locale } from '../content/types';
import { getWord, type WordId } from '../content/words';
import { t, type StringKey } from '../i18n';
import { CHECK_UNIT_MAX, CONFIRM_PER_REVIEW, daysUntilDue, dueWords, type Deck } from '../state/srs';
import { COLORS, UI, FONT, ThemeStyle, RADIUS, SPACE } from '../theme';
import { SCENE_INK, SCENE_WORD_COPY, SceneWordTag } from '../components/SceneWordTag';
import { LineId, lineOf } from '../content/lines';
import {
  currentUnit,
  isDue,
  knownWords,
  learnedWords,
  searchAll,
  shelfByKey,
  shelfCount,
  shelvesOf,
  skippedChecks,
  startingLens,
  startingShelf,
  unitSpan,
  WordFilter,
  WordLens,
  wordStatus,
  WordStatus,
  type SkippedCheck,
} from './words/wordShelves';
import { WordPreview } from './words/WordPreview';
import { Sheet } from '../components/Sheet';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { FilterChip, SearchBox, ShelfTab } from '../components/ShelfControls';
import { pt } from './placement/copy';

/**
 * WordsView is everything the learner has picked on the page: the lens (level or topic), which
 * shelf of it, the search text, the filter, and which units are expanded.
 */
type WordsView = { lens: WordLens; shelf: string; query: string; filter: WordFilter; open: ReadonlySet<string> };

/** LENS_LABELS pairs each lens with its switch label. */
const LENS_LABELS: readonly { lens: WordLens; label: StringKey }[] = [
  { lens: WordLens.Level, label: 'lensLevel' },
  { lens: WordLens.Topic, label: 'lensTopic' },
];

/** FILTER_LABELS pairs each filter with its chip label. */
const FILTER_LABELS: readonly { filter: WordFilter; label: StringKey }[] = [
  { filter: WordFilter.All, label: 'filterAll' },
  { filter: WordFilter.Learned, label: 'filterLearned' },
  { filter: WordFilter.ToConfirm, label: 'filterSkipped' },
  { filter: WordFilter.Due, label: 'filterDue' },
];

/**
 * WordBlock is one collapsible block of the list: a unit on a shelf, or one shelf's matches
 * when searching. words is all of its words; shown is what the filter leaves.
 */
type WordBlock = {
  id: string;
  tag: string;
  /** tagColor colours a line scene's tag in its line colour; HSK tags use the theme colour. */
  tagColor?: string;
  title: string;
  words: readonly WordId[];
  known: ReadonlySet<WordId>;
  learned: number;
  /** confirming counts the block's words from tested-out units still to confirm. */
  confirming: number;
  shown: readonly WordId[];
  /** levelTags marks each HSK word with its level, in line scenes where HSK and scene words mix. */
  levelTags: boolean;
};

/**
 * WordsScreen is the learner's word bank. Words are shelved by HSK level and by line (daily
 * life, work), then grouped into collapsible unit blocks, so a 2,000-word course reads as a
 * short list of units. A search box finds any word by hanzi, pinyin or meaning on every shelf,
 * and a filter narrows to learned words or the ones due for review.
 */
export function WordsScreen(props: {
  completed: readonly string[];
  line: LineId;
  deck: Deck;
  /** skipped lists the units the learner skipped at placement or by a jump test. */
  skipped: readonly string[];
  /** toConfirm lists words from skipped units the learner has not checked yet. */
  toConfirm: readonly WordId[];
  locale: Locale;
  onReview: () => void;
  /** onConfirm checks the given words now, e.g. one unit's words still to confirm. */
  onConfirm: (words: readonly WordId[]) => void;
}) {
  const { locale, deck, completed } = props;
  const learned = learnedWords(completed, deck, props.skipped);
  // Words learned since the last visit light up once; the visit is recorded when the page first lays out.
  const [lit] = useState(() => newlyLearned(learned));
  const recorded = useRef(false);
  const recordVisit = () => {
    if (recorded.current) return;
    recorded.current = true;
    markWordsSeen(learned);
  };
  const confirm = new Set(props.toConfirm);
  // The word being previewed in the sheet; the sheet shows while this is set.
  const [preview, setPreview] = useState<WordId | null>(null);
  const openAt = (key: string): ReadonlySet<string> => {
    const unit = currentUnit(shelfByKey(key).units, completed);
    return new Set(unit ? [unit] : []);
  };
  const [view, setView] = useState<WordsView>(() => {
    const lens = startingLens(props.line);
    const shelf = startingShelf(lens, completed, props.line);
    return { lens, shelf, query: '', filter: WordFilter.All, open: openAt(shelf) };
  });
  const now = new Date();
  const due = dueWords(deck, now).length;
  const shelf = shelfByKey(view.shelf);
  const searching = view.query.trim() !== '';
  // Level or topic, the shelf and the status filter live in one sheet behind the Filter button (Hui 12-18, C2).
  const [filtering, setFiltering] = useState(false);

  const pool: readonly Omit<WordBlock, 'learned' | 'confirming' | 'shown'>[] = searching
    ? searchAll(view.query).map((g) => ({ id: g.key, tag: '', title: g.name[locale], words: g.words, known: learned, levelTags: g.words.some((w) => getWord(w).scene) }))
    : shelf.units.map((u) => ({
        id: u.unit.id,
        tag: u.tag[locale],
        tagColor: u.line === LineId.Hsk ? undefined : lineOf(u.line).color,
        title: u.unit.title[locale],
        words: u.words,
        known: knownWords(u, learned, completed),
        levelTags: u.line !== LineId.Hsk,
      }));
  const keep = (w: WordId, known: ReadonlySet<WordId>): boolean => {
    if (view.filter === WordFilter.Learned) return known.has(w);
    if (view.filter === WordFilter.ToConfirm) return !known.has(w) && confirm.has(w);
    if (view.filter === WordFilter.Due) return isDue(deck, w, now);
    return true;
  };
  const counts: Record<WordFilter, number> = {
    [WordFilter.All]: new Set(pool.flatMap((b) => b.words)).size,
    [WordFilter.Learned]: new Set(pool.flatMap((b) => b.words.filter((w) => b.known.has(w)))).size,
    [WordFilter.ToConfirm]: new Set(pool.flatMap((b) => b.words.filter((w) => !b.known.has(w) && confirm.has(w)))).size,
    [WordFilter.Due]: new Set(pool.flatMap((b) => b.words.filter((w) => isDue(deck, w, now)))).size,
  };
  const blocks: WordBlock[] = pool
    .map((b) => ({
      ...b,
      learned: b.words.filter((w) => b.known.has(w)).length,
      confirming: b.words.filter((w) => !b.known.has(w) && confirm.has(w)).length,
      shown: b.words.filter((w) => keep(w, b.known)),
    }))
    .filter((b) => b.shown.length > 0);
  // A search or the due filter shows a short, chosen set, so every block opens; otherwise the learner decides.
  const expandAll = searching || view.filter === WordFilter.Due || view.filter === WordFilter.ToConfirm;
  // The To confirm chip only appears for learners who tested out of units.
  const filters = FILTER_LABELS.filter((f) => f.filter !== WordFilter.ToConfirm || confirm.size > 0);

  const pickShelf = (key: string) => setView({ ...view, shelf: key, open: openAt(key) });
  const pickLens = (lens: WordLens) => {
    if (lens === view.lens) return;
    const key = startingShelf(lens, completed, props.line);
    setView({ ...view, lens, shelf: key, open: openAt(key) });
  };
  const toggleUnit = (id: string) => {
    const open = new Set(view.open);
    if (!open.delete(id)) open.add(id);
    setView({ ...view, open });
  };

  return (
    <View style={styles.screen} onLayout={recordVisit}>
      <ScrollView ref={tabScrollRef} style={styles.body} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {(learned.size > 0 || confirm.size > 0) && (
          <ReviewStrip
            due={due}
            checking={skippedChecks(props.toConfirm.slice(0, CONFIRM_PER_REVIEW), props.toConfirm)}
            locale={locale}
            onReview={props.onReview}
          />
        )}
        <View style={styles.toolRow}>
          <SearchBox
            query={view.query}
            placeholder={t(locale, 'searchWords')}
            clearLabel={t(locale, 'clearSearch')}
            onChange={(query) => setView({ ...view, query })}
          />
          <FilterButton
            label={searching ? t(locale, 'filters') : `${shelf.name[locale]} · ${t(locale, FILTER_LABELS.find((f) => f.filter === view.filter)?.label ?? 'filterAll')}`}
            a11y={t(locale, 'filters')}
            onPress={() => setFiltering(true)}
          />
        </View>
        {blocks.length === 0 && (
          <Text style={styles.empty}>{t(locale, view.filter === WordFilter.Due && !searching ? 'noWordsDue' : 'noWordsMatch')}</Text>
        )}
        {blocks.map((b) => (
          <UnitBlock
            key={b.id}
            item={b}
            open={expandAll || view.open.has(b.id)}
            deck={deck}
            now={now}
            locale={locale}
            toConfirm={confirm}
            lit={lit}
            onToggle={expandAll ? undefined : () => toggleUnit(b.id)}
            onPreview={(word) => {
              usageData.track({ name: EventName.WordOpen, item: word });
              setPreview(word);
            }}
            onConfirm={() => props.onConfirm(b.words.filter((w) => !b.known.has(w) && confirm.has(w)))}
          />
        ))}
      </ScrollView>
      {filtering && (
        <Sheet locale={locale} title={t(locale, 'filters')} onClose={() => setFiltering(false)}>
          <View style={styles.sheetBody}>
            <SegmentedTabs
              segments={LENS_LABELS.map((l) => ({ id: l.lens, name: t(locale, l.label) }))}
              selected={view.lens}
              onSelect={pickLens}
            />
            <View style={styles.shelves}>
              {shelvesOf(view.lens).map((s) => {
                const c = shelfCount(s, learned, completed);
                return <ShelfTab key={s.key} name={s.name[locale]} note={`${c.known}/${c.total}`} on={s.key === shelf.key} onPress={() => pickShelf(s.key)} />;
              })}
            </View>
            <View style={styles.filters}>
              {filters.map((f) => (
                <FilterChip
                  key={f.filter}
                  label={t(locale, f.label)}
                  count={counts[f.filter]}
                  on={view.filter === f.filter}
                  onPress={() => setView({ ...view, filter: f.filter })}
                />
              ))}
            </View>
          </View>
        </Sheet>
      )}
      {preview && <WordPreview word={preview} locale={locale} onClose={() => setPreview(null)} />}
    </View>
  );
}

/**
 * FilterButton sits beside the search box and names what the list shows now, such as "HSK 1 · All";
 * it opens the sheet with level or topic, the shelf and the status filter.
 */
function FilterButton(props: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.a11y}: ${props.label}`}
      onPress={props.onPress}
      style={({ pressed }) => [styles.filterButton, pressed && { opacity: 0.85 }]}
    >
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M4 6h16M7 12h10M10 18h4" stroke={UI.ink} strokeWidth={2.4} strokeLinecap="round" />
      </Svg>
      <Text style={styles.filterButtonText} numberOfLines={1}>
        {props.label}
      </Text>
    </Pressable>
  );
}

/**
 * ReviewStrip is the daily review bar: how many words are due, how many skipped words it checks and from which units,
 * and the button to start.
 */
function ReviewStrip(props: { due: number; checking: readonly SkippedCheck[]; locale: Locale; onReview: () => void }) {
  const refined = useThemeStyle() === ThemeStyle.Refined;
  const checking = props.checking.reduce((n, c) => n + c.checking.length, 0);
  const done = props.due === 0 && checking === 0;
  const parts = [
    ...(props.due > 0 ? [`${props.due} ${t(props.locale, 'wordsDue')}`] : []),
    ...(checking > 0 ? [pt(props.locale, 'checkSkippedPart', { n: checking })] : []),
  ];
  return (
    <View style={[styles.review, useCardShape(), done && !refined && styles.reviewDone]}>
      <View style={styles.reviewRow}>
        {refined ? <ReviewIcon done={done} /> : <Panda size={44} mood={done ? 'cheer' : 'happy'} />}
        <View style={styles.reviewText}>
          <Text style={styles.reviewTitle}>{t(props.locale, 'reviewDue')}</Text>
          <Text style={styles.reviewHint} numberOfLines={2}>
            {done ? t(props.locale, 'allCaughtUp') : parts.join(' · ')}
          </Text>
        </View>
        {!done && (
          <Press3D label={t(props.locale, 'startReview')} onPress={props.onReview} bg={UI.primary} edge={UI.primaryEdge}>
            <Text style={styles.reviewButton}>{t(props.locale, 'startReview')}</Text>
          </Press3D>
        )}
      </View>
      {checking > 0 && (
        <Text style={styles.reviewFrom} numberOfLines={1}>
          {pt(props.locale, 'checkSkippedFrom', { where: unitSpan(props.checking) })}
        </Text>
      )}
    </View>
  );
}

/**
 * UnitBlock is one block on the Words page (a unit, or a shelf's search matches): a header with its tag, title and learned
 * count over a thin progress bar, and, when open, the unit's word cards.
 * Without onToggle the block is fixed open (search and due views).
 */
function UnitBlock(props: {
  item: WordBlock;
  open: boolean;
  deck: Deck;
  now: Date;
  locale: Locale;
  toConfirm: ReadonlySet<WordId>;
  /** lit holds the words learned since the last visit, whose cards light up once. */
  lit: ReadonlySet<WordId>;
  onToggle?: () => void;
  onPreview: (word: WordId) => void;
  onConfirm: () => void;
}) {
  const { item, locale } = props;
  const words = item.words;
  const ui = useUiPalette();
  const shape = useCardShape();
  const width = Math.min(useWindowDimensions().width, 640) - CONTENT_PAD * 2 - (BLOCK_PAD + BLOCK_BORDER) * 2;
  const columns = width >= 460 ? 4 : 3;
  const cell = { width: (width - GRID_GAP * (columns - 1)) / columns };
  const started = item.learned > 0;
  // The block's newly learned cards light up one after another, in the order they are shown.
  const lighting = item.shown.filter((w) => props.lit.has(w) && item.known.has(w));
  return (
    <View style={[styles.block, shape]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: props.open }}
        accessibilityLabel={item.title}
        disabled={!props.onToggle}
        onPress={props.onToggle}
        style={styles.blockHead}
      >
        <View style={styles.blockTitles}>
          <View style={styles.blockTitleRow}>
            {item.tag !== '' && (
              <Text numberOfLines={1} style={[styles.blockTag, item.tagColor !== undefined && { color: item.tagColor }, !started && styles.mutedInk]}>{item.tag}</Text>
            )}
            <Text style={[styles.blockTitle, !started && styles.mutedInk]} numberOfLines={1}>
              {item.title}
            </Text>
            {item.confirming > 0 && (
              <View style={styles.skippedPill}>
                <Text style={styles.skippedPillText}>{pt(locale, 'skippedTag')}</Text>
              </View>
            )}
          </View>
          <View style={styles.blockTrack}>
            <View style={[styles.blockFill, { width: `${(item.learned / words.length) * 100}%` }]} />
          </View>
        </View>
        <Text style={styles.blockCount}>
          {item.learned}/{words.length}
        </Text>
        {props.onToggle && (
          <Svg width={14} height={14} viewBox="0 0 24 24" style={props.open ? styles.chevronOpen : undefined}>
            <Path d="M9 5l7 7-7 7" stroke={ui.muted} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        )}
      </Pressable>
      {props.open && item.shown.some((w) => getWord(w).scene) && (
        <View style={styles.sceneNote}>
          <SceneWordTag locale={locale} compact />
          <Text style={styles.sceneNoteText}>{SCENE_WORD_COPY.explain[locale]}</Text>
        </View>
      )}
      {props.open && item.confirming > 0 && <SkippedNote words={Math.min(item.confirming, CHECK_UNIT_MAX)} locale={locale} onCheck={props.onConfirm} />}
      {props.open && (
        <View style={styles.grid}>
          {item.shown.map((id) => (
            <WordCard
              key={id}
              id={id}
              status={wordStatus(id, item.known, props.toConfirm)}
              onPreview={() => props.onPreview(id)}
              days={props.deck[id] ? daysUntilDue(props.deck[id], props.now) : undefined}
              locale={locale}
              levelTag={item.levelTags}
              artless={!item.shown.some(hasPicture)}
              lightOrder={lighting.includes(id) ? lighting.indexOf(id) : undefined}
              style={cell}
            />
          ))}
        </View>
      )}
    </View>
  );
}

/**
 * WordCard is one word: picture, pinyin, hanzi and meaning. Learned words and words to confirm
 * play their sound when tapped; a word not reached yet carries a small New mark and opens a preview instead.
 */
type WordCardProps = {
  id: WordId;
  status: WordStatus;
  onPreview: () => void;
  days?: number;
  locale: Locale;
  levelTag: boolean;
  /** artless is set when no word in the block has a picture: the picture row shrinks to a strip for the tags and sound mark. */
  artless: boolean;
  /** lightOrder is set on a word learned since the last visit: its place in the block's run of cards lighting up. */
  lightOrder?: number;
  style: object;
};

function WordCard(props: WordCardProps) {
  if (props.lightOrder === undefined) return <WordCardBody {...props} />;
  return <LightingWordCard {...props} order={props.lightOrder} />;
}

/** LightingWordCard is a newly learned word's card, which lights up once (only these cards carry the animation). */
function LightingWordCard(props: WordCardProps & { order: number }) {
  return <WordCardBody {...props} light={useLightUp(props.order)} />;
}

/** NEW_MARK labels a word the learner has not reached yet (Hui 12-18, C3: full colour, a small grey mark, no lock). */
const NEW_MARK: Record<Locale, string> = { en: 'New', id: 'Baru' };

function WordCardBody(props: WordCardProps & { light?: LightUp }) {
  const { light } = props;
  const w = getWord(props.id);
  const notYet = props.status === WordStatus.NotYet;
  const heroHanzi = !props.artless && !hasPicture(props.id);
  return (
    <Press3D label={w.hanzi} onPress={notYet ? props.onPreview : () => speakChinese(w.hanzi)} bg={UI.surface} edge={UI.line} style={props.style}>
      <View>
        {/* A word's tag sits above its picture, never on it, so the drawing is always seen whole. */}
        <Animated.View style={[styles.art, (w.scene || props.levelTag) && styles.artTagged, props.artless && styles.artless, light?.dim]}>
          {/* A word without a picture, among words that have one, puts its hanzi here instead, so the hanzi is printed once (D4). */}
          {hasPicture(props.id) ? <WordPicture word={props.id} width={76} /> : heroHanzi && <Text style={styles.artHanzi} numberOfLines={1} adjustsFontSizeToFit>{w.hanzi}</Text>}
          <View style={styles.corner}>
            {notYet && (
              <View style={styles.newMark}>
                <Text style={styles.newMarkText}>{NEW_MARK[props.locale]}</Text>
              </View>
            )}
            {!notYet && !light && <SoundIcon />}
            {light && <LightingIcon light={light} />}
          </View>
          {w.scene ? (
            <View style={[styles.sceneTag, styles.sceneCorner]}>
              <Text style={styles.sceneCornerText}>{SCENE_WORD_COPY.short[props.locale]}</Text>
            </View>
          ) : (
            props.levelTag && (
              <View style={[styles.sceneTag, styles.levelTag]}>
                <Text style={styles.levelTagText}>HSK {w.level}</Text>
              </View>
            )
          )}
        </Animated.View>
        <Animated.View style={[styles.card, heroHanzi && styles.cardHeroHanzi, light?.dim]}>
          <Text style={styles.pinyin} numberOfLines={1}>
            {w.pinyin}
          </Text>
          {!heroHanzi && (
            <Text style={styles.hanzi} numberOfLines={1}>
              {w.hanzi}
            </Text>
          )}
          <Text style={styles.meaning} numberOfLines={1}>
            {w.gloss[props.locale]}
          </Text>
        </Animated.View>
        {props.days !== undefined && <DueTag days={props.days} locale={props.locale} />}
        {notYet && (
          <View style={[styles.due, styles.footNotYet]}>
            <Text style={styles.dueText}>{pt(props.locale, 'previewTag')}</Text>
          </View>
        )}
      </View>
    </Press3D>
  );
}

/** LIGHT_DELAY is when the first newly learned card lights, once the page has settled; LIGHT_STAGGER spaces the rest. */
const LIGHT_DELAY = 450;
const LIGHT_STAGGER = 110;

/** LightUp is the styles of a card lighting up: the card coming to full colour, the lock giving way to the sound mark, and a ring. */
type LightUp = { dim: ViewStyleAnim; lock: ViewStyleAnim; mark: ViewStyleAnim; ring: ViewStyleAnim; onLayout: () => void };
type ViewStyleAnim = ReturnType<typeof useAnimatedStyle>;

/**
 * useLightUp plays a newly learned word's card lighting up once: it comes up from the faded look of a word
 * not reached yet to full colour, the lock fades as the sound mark grows in, and a thin ring spreads from
 * the mark and fades. order staggers the cards of one block.
 */
function useLightUp(order: number): LightUp {
  const { value, onLayout } = useAnimateOnLayout((v) => {
    v.value = withDelay(LIGHT_DELAY + order * LIGHT_STAGGER, withTiming(1, { duration: 720, easing: EASE_OUT }));
  });
  const dim = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * value.value }));
  const lock = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - value.value * 2.5) }));
  const mark = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (value.value - 0.2) / 0.5));
    return { opacity: t, transform: [{ scale: 0.6 + 0.4 * t }] };
  });
  const ring = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (value.value - 0.25) / 0.75));
    return { opacity: t === 0 ? 0 : 0.6 * (1 - t), transform: [{ scale: 1 + 1.8 * t }] };
  });
  return { dim, lock, mark, ring, onLayout };
}

/** LightingIcon is the card corner while it lights: the lock fading out under the sound mark and its ring. */
function LightingIcon(props: { light: LightUp }) {
  const { light } = props;
  return (
    <View onLayout={light.onLayout} style={styles.lightIcon}>
      <Animated.View style={[styles.lightLayer, light.lock]}>
        <LockIcon />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.lightRing, light.ring]} />
      <Animated.View style={[styles.lightLayer, light.mark]}>
        <SoundIcon />
      </Animated.View>
    </View>
  );
}

/**
 * SkippedNote opens a skipped unit: it says once, for the whole unit, why its words are not checked yet and what the
 * check does, with the button that checks them all. The word cards themselves carry no mark.
 */
function SkippedNote(props: { words: number; locale: Locale; onCheck: () => void }) {
  const { locale } = props;
  return (
    <View style={styles.skippedNote}>
      <View style={styles.skippedHead}>
        <Text style={styles.skippedTitle}>{pt(locale, 'skippedUnitTitle')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={props.onCheck}
          style={({ pressed }) => [styles.skippedButton, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.skippedButtonText}>{pt(locale, 'checkUnit', { n: props.words })}</Text>
        </Pressable>
      </View>
      <Text style={styles.skippedHint}>{pt(locale, 'skippedUnitHint')}</Text>
    </View>
  );
}

/** DueTag is the card's footer strip saying when a word comes up for review next: now, or in N days. */
function DueTag(props: { days: number; locale: Locale }) {
  const now = props.days === 0;
  return (
    <View style={[styles.due, now && styles.dueNow]}>
      <View style={[styles.dueDot, { backgroundColor: now ? COLORS.sky : COLORS.jade }]} />
      <Text style={[styles.dueText, now && styles.dueNowText]}>
        {now ? t(props.locale, 'dueNow') : `${props.days} ${t(props.locale, 'dayShort')}`}
      </Text>
    </View>
  );
}

/** SoundIcon hints that a learned word card plays its sound when tapped. */
function SoundIcon() {
  return (
    <Svg width={12} height={12} viewBox="0 0 24 24">
      <Path d="M3 9v6h4l5 4V5L7 9H3z" fill={COLORS.sky} />
      <Path d="M16 8.5a5 5 0 0 1 0 7" stroke={COLORS.sky} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** LockIcon marks a word whose lesson is not finished yet. */
function LockIcon() {
  const ui = useUiPalette();
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path d="M7 10V7a5 5 0 0 1 10 0v3" stroke={ui.muted} strokeWidth={3} fill="none" />
      <Path d="M5 10h14v11H5z" fill={ui.muted} />
    </Svg>
  );
}

/** ReviewIcon is the refined look's mark for the daily review bar: a loop arrow, or a tick when caught up. */
function ReviewIcon(props: { done: boolean }) {
  const ui = useUiPalette();
  const ink = props.done ? ui.primaryEdge : COLORS.skyEdge;
  return (
    <View style={[styles.reviewIcon, { backgroundColor: props.done ? ui.primarySoft : ui.skySoft }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24">
        {props.done ? (
          <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={ink} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5" stroke={ink} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </Svg>
    </View>
  );
}

const CONTENT_PAD = 16;
const BLOCK_PAD = 10;
const GRID_GAP = 8;
/** BLOCK_BORDER is the unit block's side border (the playful width; the refined hairline is thinner). */
const BLOCK_BORDER = 2;

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  body: { flex: 1 },
  content: { padding: CONTENT_PAD, paddingTop: SPACE.md, gap: 10 },
  review: {
    gap: SPACE.sm,
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: UI.line,
    borderRadius: RADIUS.lg,
    paddingVertical: 10,
    paddingHorizontal: SPACE.md,
  },
  reviewDone: { backgroundColor: UI.goodSoft },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewFrom: { fontSize: 13, fontWeight: '700', color: UI.muted, paddingTop: SPACE.sm, borderTopWidth: 1, borderTopColor: UI.line },
  reviewText: { flex: 1 },
  reviewTitle: { fontSize: 15, fontWeight: '900' },
  reviewHint: { fontSize: 13, fontWeight: '700', color: UI.muted },
  reviewIcon: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  reviewButton: { color: '#fff', fontSize: 14, fontWeight: '900', paddingHorizontal: 14, paddingVertical: SPACE.sm },
  shelves: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sheetBody: { gap: SPACE.lg, paddingBottom: SPACE.md },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  empty: { textAlign: 'center', color: UI.muted, fontSize: 14, fontWeight: '700', paddingVertical: SPACE.xxl },
  block: { backgroundColor: UI.surface, borderWidth: BLOCK_BORDER, borderBottomWidth: 4, borderColor: UI.line, borderRadius: RADIUS.lg, overflow: 'hidden' },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: SPACE.md },
  blockTitles: { flex: 1, gap: 7 },
  blockTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: SPACE.sm },
  blockTag: { flexShrink: 0, fontSize: 13, fontWeight: '900', color: UI.primaryInk },
  blockTitle: { flexShrink: 1, fontSize: 15, fontWeight: '800' },
  mutedInk: { color: UI.muted },
  blockTrack: { height: 4, borderRadius: 2, backgroundColor: UI.line, overflow: 'hidden' },
  blockFill: { height: '100%', borderRadius: 2, backgroundColor: UI.primary },
  blockCount: { fontSize: 13, fontWeight: '800', color: UI.muted, minWidth: 38, textAlign: 'right' },
  chevronOpen: { transform: [{ rotate: '90deg' }] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP, padding: BLOCK_PAD, paddingTop: 0 },
  art: { height: 68, alignItems: 'center', justifyContent: 'center', backgroundColor: UI.bg, borderBottomWidth: 1, borderBottomColor: UI.line },
  /** artTagged makes room for the tag row above the picture: tag 5–20, picture 23–80. */
  artTagged: { height: 86, justifyContent: 'flex-end', paddingBottom: 6 },
  artless: { height: 26 },
  artHanzi: { fontFamily: FONT.hanzi, fontSize: 28, lineHeight: 36, fontWeight: '700', paddingHorizontal: SPACE.xs },
  /** cardHeroHanzi shares out the missing hanzi line's 31 points above and below, so every card in the block stays the same height. */
  cardHeroHanzi: { paddingTop: 20, paddingBottom: 23 },
  corner: { position: 'absolute', top: 6, right: 6 },
  newMark: { borderRadius: RADIUS.pill, backgroundColor: UI.line, paddingHorizontal: 6, paddingVertical: 1 },
  newMarkText: { fontSize: 11, fontWeight: '700', color: UI.muted },
  lightIcon: { width: 12, height: 12 },
  lightLayer: { position: 'absolute', left: 0, top: 0, width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  lightRing: { position: 'absolute', left: -2, top: -2, width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: COLORS.sky },
  sceneTag: { position: 'absolute', top: 5, left: 5 },
  sceneCorner: { borderRadius: RADIUS.pill, borderWidth: 1, borderColor: SCENE_INK.edge, backgroundColor: SCENE_INK.bg, paddingHorizontal: 5 },
  sceneCornerText: { fontSize: 11, fontWeight: '900', color: SCENE_INK.ink },
  levelTag: { borderRadius: RADIUS.pill, borderWidth: 1, borderColor: UI.line, backgroundColor: UI.surface, paddingHorizontal: 5 },
  levelTagText: { fontSize: 11, fontWeight: '800', color: UI.muted },
  sceneNote: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginHorizontal: BLOCK_PAD, marginBottom: SPACE.sm },
  sceneNoteText: { flex: 1, minWidth: 160, fontSize: 13, fontWeight: '600', color: UI.muted },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  filterButton: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '50%', height: 42, paddingHorizontal: SPACE.md, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: UI.line, backgroundColor: UI.surface },
  filterButtonText: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: UI.ink },
  card: { alignItems: 'center', paddingTop: 5, paddingBottom: 7, paddingHorizontal: SPACE.xs },
  footNotYet: { backgroundColor: UI.bg },
  skippedPill: { flexShrink: 0, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: UI.line, backgroundColor: UI.bg, paddingHorizontal: 7, paddingVertical: 1 },
  skippedPillText: { fontSize: 11, fontWeight: '800', color: UI.muted },
  skippedHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  skippedNote: { gap: 6, marginHorizontal: BLOCK_PAD, marginBottom: 10, padding: SPACE.md, borderRadius: RADIUS.md, backgroundColor: UI.bg },
  skippedTitle: { flex: 1, fontSize: 14, fontWeight: '900' },
  skippedHint: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: UI.muted },
  skippedButton: { borderRadius: RADIUS.md, backgroundColor: UI.primary, paddingHorizontal: 14, paddingVertical: SPACE.sm },
  skippedButtonText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  pinyin: { fontSize: 11, fontWeight: '700', color: UI.primaryInk },
  hanzi: { fontFamily: FONT.hanzi, fontSize: 24, lineHeight: 31, fontWeight: '700' },
  meaning: { fontSize: 11, fontWeight: '600', color: UI.muted },
  due: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 3,
    borderTopWidth: 1,
    borderTopColor: UI.line,
  },
  dueNow: { backgroundColor: UI.skySoft },
  dueDot: { width: 6, height: 6, borderRadius: 3 },
  dueText: { fontSize: 11, fontWeight: '800', color: UI.muted },
  dueNowText: { color: COLORS.skyEdge },
});
