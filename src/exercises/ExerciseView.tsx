import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { fadeIn, riseIn } from '../components/motion';
import { Mascot, Speaker } from '../components/characters';
import { hasPicture, WordPicture } from '../components/pictures';
import { IllustrationHint } from '../appearance/IllustrationHint';
import { ExerciseLayout, useCompact } from '../components/ExerciseLayout';
import { Text } from '../components/Text';
import { Button, Chip, HanziLine, SentenceView, SpeakButton, SpeechBubble, useCardShape } from '../components/ui';
import { cardHeading } from '../content/grammarTags';
import { sentencePinyin, sentenceText } from '../content/sentence';
import { Character, ExerciseKind as K, type Exercise, type Locale, type Sentence } from '../content/types';
import { getWord, type WordId } from '../content/words';
import { t } from '../i18n';
import { COLORS, UI, FONT, RADIUS, SPACE } from '../theme';
import { BuildExercise } from './BuildExercise';
import { ChoiceExercise, ChoiceLayout } from './ChoiceExercise';
import { MatchExercise } from './MatchExercise';
import { ChatExercise, CultureNote, GroupReplyExercise, OverhearExercise, SpotExercise } from './SceneExercises';
import { SpeakExercise } from './SpeakExercise';
import { WriteExercise } from './WriteExercise';
import { ListenPassageExercise, ReadPassageExercise, RetellExercise, StudyExercise } from './PassageExercises';
import { ClozeExercise, CollocateExercise, ContrastExercise, InsertExercise, OrderExercise } from './TextExercises';
import { ComposeExercise, EssayExercise } from './WritingExercises';
import { PinyinMode, useReading } from '../components/reading';
import { useState } from 'react';
import { SCENE_INK, SCENE_WORD_COPY, SceneWordTag } from '../components/SceneWordTag';
import { GrammarBookLink } from '../grammar/GrammarBookLink';
import { HSK_RED } from '../content/lines';

type Props = {
  exercise: Exercise;
  locale: Locale;
  graded: boolean;
  onGraded: (correct: boolean) => void;
  onAdvance: () => void;
};

/** ExerciseView renders whichever exercise type comes next in the lesson. */
export function ExerciseView(props: Props) {
  const { exercise: ex, locale } = props;
  const compact = useCompact();
  const face = compact ? 72 : 96;
  const shared = { checkLabel: t(locale, 'check'), graded: props.graded, onGraded: props.onGraded };
  const { pinyin, test } = useReading();
  // Answer cards carry pinyin where the level shows it; the translation waits until the answer is graded.
  const pinyinOf = (s: Sentence) => (pinyin === PinyinMode.Always ? sentencePinyin(s) : undefined);
  // Once graded, every word choice says what it is, so a wrong pick shows which two words got mixed up.
  const soundOf = (id: WordId) => (pinyin === PinyinMode.Off ? undefined : getWord(id).pinyin);

  switch (ex.kind) {
    case K.NewWord:
      return (
        <NewWordCard
          word={ex.word}
          example={ex.example}
          collocations={ex.collocations}
          locale={locale}
          onAdvance={props.onAdvance}
        />
      );

    case K.Grammar: {
      return (
        <ExerciseLayout footer={<Button label={t(locale, 'gotIt')} onPress={props.onAdvance} />}>
          <View style={styles.grammar}>
            <View style={styles.grammarHead}>
              <Text style={styles.grammarKicker}>{t(locale, 'grammar')}</Text>
              <Text style={styles.grammarTitle}>{cardHeading(ex.card.title, locale)}</Text>
            </View>
            <View style={styles.grammarBody}>
              <View style={styles.pattern}>
                <Text style={styles.patternText}>{ex.card.pattern}</Text>
              </View>
              <Text style={styles.rule}>{ex.card.rule[locale]}</Text>
              <View style={styles.examples}>
                {ex.card.examples.map((s) => (
                  <SentenceView key={sentenceText(s)} sentence={s} locale={locale} size={20} />
                ))}
              </View>
            </View>
            <GrammarBookLink card={ex.card} locale={locale} />
          </View>
        </ExerciseLayout>
      );
    }

    case K.ChooseMeaning: {
      const w = getWord(ex.word);
      return (
        <ChoiceExercise
          {...shared}
          title={t(locale, 'chooseMeaning')}
          prompt={
            test ? (
              <View style={styles.testWord}>
                <HanziLine hanzi={w.hanzi} pinyin={w.pinyin} size={40} />
              </View>
            ) : (
              <Speaker who={Mascot} size={face}>
                <View style={styles.bubbleWord}>
                  <SpeakButton text={w.hanzi} size={38} />
                  <View style={styles.wordWithTag}>
                    <HanziLine hanzi={w.hanzi} pinyin={w.pinyin} size={30} />
                    {w.scene && <SceneWordTag locale={locale} compact />}
                  </View>
                </View>
              </Speaker>
            )
          }
          layout={ChoiceLayout.List}
          choices={ex.options.map((id) => ({ key: id, main: getWord(id).gloss[locale], meaning: [getWord(id).hanzi, soundOf(id)].filter(Boolean).join(' ') }))}
          answerKey={ex.word}
        />
      );
    }

    case K.ChooseHanzi:
      return (
        <ChoiceExercise
          {...shared}
          title={`${t(locale, 'chooseHanzi')} “${getWord(ex.word).gloss[locale]}”`}
          prompt={null}
          layout={ChoiceLayout.Hanzi}
          choices={ex.options.map((id) => ({
            key: id,
            main: getWord(id).hanzi,
            sub: pinyin === PinyinMode.Off ? undefined : getWord(id).pinyin,
            meaning: getWord(id).gloss[locale],
            // Pictures only when every option has one: a stand-in card would repeat the hanzi it sits on (D4).
            picture: test || !ex.options.every(hasPicture) ? undefined : <WordPicture word={id} width={compact ? 76 : 104} />,
          }))}
          answerKey={ex.word}
        />
      );

    case K.Listen:
      return (
        <ChoiceExercise
          {...shared}
          title={t(locale, 'listen')}
          prompt={
            <View style={styles.listen}>
              <SpeakButton text={getWord(ex.word).hanzi} size={compact ? 84 : 104} />
              <SpeakButton text={getWord(ex.word).hanzi} size={compact ? 52 : 60} slow />
            </View>
          }
          layout={ChoiceLayout.Hanzi}
          choices={ex.options.map((id) => ({ key: id, main: getWord(id).hanzi, meaning: [soundOf(id), getWord(id).gloss[locale]].filter(Boolean).join(' · ') }))}
          answerKey={ex.word}
        />
      );

    case K.Tone: {
      const w = getWord(ex.word);
      return (
        <ChoiceExercise
          {...shared}
          title={t(locale, 'tone')}
          prompt={
            <Speaker who={Character.Wang} size={face}>
              <View style={styles.bubbleWord}>
                <SpeakButton text={w.hanzi} size={38} />
                <View>
                  <Text style={styles.bubbleHanzi}>{w.hanzi}</Text>
                  <Text style={styles.muted}>{w.gloss[locale]}</Text>
                </View>
              </View>
            </Speaker>
          }
          layout={ChoiceLayout.List}
          choices={ex.options.map((p) => ({ key: p, main: p }))}
          answerKey={w.pinyin}
        />
      );
    }

    case K.Respond:
      return (
        <ChoiceExercise
          {...shared}
          title={t(locale, 'respond')}
          prompt={
            test ? (
              <View style={styles.testWord}>
                <RespondPrompt prompt={ex.prompt} locale={locale} graded={props.graded} />
              </View>
            ) : (
              <Speaker who={ex.speaker} size={face}>
                <RespondPrompt prompt={ex.prompt} locale={locale} graded={props.graded} />
              </Speaker>
            )
          }
          layout={ChoiceLayout.List}
          choices={ex.options.map((s) => ({ key: sentenceText(s), main: sentenceText(s), sub: pinyinOf(s), sentence: s, meaning: s.gloss[locale] }))}
          answerKey={sentenceText(ex.options[ex.answer])}
        />
      );

    case K.Build:
      return (
        <BuildExercise
          sentence={ex.sentence}
          distractors={ex.distractors}
          locale={locale}
          graded={props.graded}
          onGraded={props.onGraded}
        />
      );

    case K.Speak:
      return (
        <SpeakExercise
          sentence={ex.sentence}
          locale={locale}
          graded={props.graded}
          onGraded={props.onGraded}
          onAdvance={props.onAdvance}
        />
      );

    case K.Write:
      return <WriteExercise word={ex.word} char={ex.char} locale={locale} onGraded={props.onGraded} onSkip={props.onAdvance} />;

    case K.Match:
      return <MatchExercise words={ex.words} locale={locale} onGraded={props.onGraded} />;

    case K.ListenPassage:
      return (
        <ListenPassageExercise {...shared} locale={locale} passage={ex.passage} question={ex.question} part={ex.part} />
      );

    case K.ReadPassage:
      return (
        <ReadPassageExercise {...shared} locale={locale} passage={ex.passage} question={ex.question} part={ex.part} />
      );

    case K.Study:
      return <StudyExercise passage={ex.passage} locale={locale} onAdvance={props.onAdvance} />;

    case K.Cloze:
      return <ClozeExercise {...shared} locale={locale} lines={ex.lines} gaps={ex.gaps} />;

    case K.Insert:
      return <InsertExercise {...shared} locale={locale} lines={ex.lines} removed={ex.removed} extra={ex.extra} />;

    case K.Order:
      return <OrderExercise {...shared} locale={locale} items={ex.items} hint={ex.hint} />;

    case K.Contrast:
      return <ContrastExercise {...shared} locale={locale} words={ex.words} note={ex.note} sentence={ex.sentence} />;

    case K.Collocate:
      return <CollocateExercise pairs={ex.pairs} locale={locale} onGraded={props.onGraded} />;

    case K.Compose:
      return <ComposeExercise {...shared} locale={locale} word={ex.word} model={ex.model} minChars={ex.minChars} />;

    case K.Essay:
      return (
        <EssayExercise
          {...shared}
          locale={locale}
          prompt={ex.prompt}
          minChars={ex.minChars}
          targets={ex.targets}
          checklist={ex.checklist}
          model={ex.model}
        />
      );

    case K.Retell:
      return (
        <RetellExercise
          {...shared}
          locale={locale}
          passage={ex.passage}
          keywords={ex.keywords}
          onAdvance={props.onAdvance}
        />
      );
    case K.Chat:
      return (
        <ChatExercise
          locale={locale}
          graded={props.graded}
          onGraded={props.onGraded}
          speaker={ex.speaker}
          history={ex.history}
          prompt={ex.prompt}
          options={ex.options}
          answer={ex.answer}
        />
      );

    case K.Spot:
      return (
        <SpotExercise
          locale={locale}
          graded={props.graded}
          onGraded={props.onGraded}
          material={ex.material}
          question={ex.question}
          answer={ex.answer}
        />
      );

    case K.Overhear:
      return (
        <OverhearExercise
          locale={locale}
          setting={ex.setting}
          graded={props.graded}
          onGraded={props.onGraded}
          speaker={ex.speaker}
          audio={ex.audio}
          question={ex.question}
          options={ex.options}
          answer={ex.answer}
        />
      );

    case K.Culture:
      return <CultureNote card={ex.card} locale={locale} onAdvance={props.onAdvance} />;

    case K.GroupReply:
      return (
        <GroupReplyExercise
          locale={locale}
          graded={props.graded}
          onGraded={props.onGraded}
          group={ex.group}
          messages={ex.messages}
          reply={ex.reply}
          distractors={ex.distractors}
        />
      );
  }
}

/**
 * RespondPrompt is what the other speaker says. From HSK 3 up it is heard
 * first: the text stays hidden until the learner answers or asks to see it.
 */
function RespondPrompt(props: { prompt: Sentence; locale: Locale; graded: boolean }) {
  const { level, test } = useReading();
  const [shown, setShown] = useState(level < 3);
  const text = sentenceText(props.prompt);
  // In a test this is a reading question: the line is shown, with no sound to lean on.
  if (test) return <HanziLine hanzi={text} pinyin={sentencePinyin(props.prompt)} size={22} sentence={props.prompt} />;
  return (
    <View style={styles.bubbleWord}>
      <SpeakButton text={text} size={38} />
      {shown || props.graded ? (
        <View style={styles.flexShrink}>
          <HanziLine hanzi={text} pinyin={sentencePinyin(props.prompt)} size={22} sentence={props.prompt} />
        </View>
      ) : (
        <Text onPress={() => setShown(true)} style={styles.showText}>
          {t(props.locale, 'showText')}
        </Text>
      )}
    </View>
  );
}

/**
 * pictureWidth sizes a new word's drawing to the screen height, so the whole card, the
 * example and the Continue button fit on one screen from an iPhone SE upwards.
 */
function pictureWidth(height: number): number {
  return Math.round(Math.min(170, Math.max(110, (height - 500) * 0.9)));
}

/** SIDE_BY_SIDE_BELOW is the screen height under which the picture sits beside the word, not above it. */
const SIDE_BY_SIDE_BELOW = 620;

/**
 * NewWordCard introduces a word with a picture, pinyin, meaning, audio and an optional
 * example. Everything sits in one compact card with the example at full width along its
 * foot, so the card reads at a glance and never needs scrolling on a phone.
 */
function NewWordCard(props: {
  word: WordId;
  example?: Sentence;
  collocations?: readonly Sentence[];
  locale: Locale;
  onAdvance: () => void;
}) {
  const w = getWord(props.word);
  const { height } = useWindowDimensions();
  const side = height < SIDE_BY_SIDE_BELOW;
  // From HSK 5 most new words are abstract: only words with a real drawing get a picture.
  const picture = w.level < 5 || hasPicture(props.word);
  const cardShape = useCardShape();
  return (
    <ExerciseLayout footer={<Button label={t(props.locale, 'continue')} onPress={props.onAdvance} />}>
      <View>
        <View style={styles.chips}>
          <Chip label={t(props.locale, 'newWord')} bg={UI.primarySoft} ink={UI.primaryInk} large />
          {!w.scene && <Chip label={`HSK ${w.level}`} dot={HSK_RED} bg={UI.surface} ink={UI.ink} large />}
          {w.scene && <SceneWordTag locale={props.locale} large />}
        </View>
        {/* Everything that marks a scene word sits above the card, so the card itself reads like any other word's. */}
        {w.scene && <Text style={styles.sceneExplain}>{SCENE_WORD_COPY.explain[props.locale]}</Text>}
        <View style={[styles.wordCard, cardShape]}>
          <View style={[styles.wordTop, side && picture && styles.wordTopSide]}>
            {picture && (
              <View style={[styles.picture, side && styles.pictureSide]}>
                <WordPicture word={props.word} width={side ? 104 : pictureWidth(height)} />
              </View>
            )}
            <View style={[styles.wordText, side && picture && styles.wordTextSide]}>
              {/* The word arrives in reading order: the hanzi with the card, then its sound, its meaning and the buttons. */}
              <Animated.View entering={fadeIn(REVEAL.pinyin)}>
                <Text style={styles.cardPinyin}>{w.pinyin}</Text>
              </Animated.View>
              <Text style={styles.cardHanzi}>{w.hanzi}</Text>
              <Animated.View entering={fadeIn(REVEAL.meaning)}>
                <Text style={[styles.cardMeaning, side && picture && styles.cardMeaningSide]}>{w.gloss[props.locale]}</Text>
              </Animated.View>
              <Animated.View entering={fadeIn(REVEAL.meaning)} style={styles.cardButtons}>
                <SpeakButton text={w.hanzi} size={42} />
                <SpeakButton text={w.hanzi} size={42} slow />
              </Animated.View>
            </View>
          </View>
          {props.example && (
            <Animated.View entering={riseIn(REVEAL.example)} style={styles.cardExample}>
              <SentenceView sentence={props.example} locale={props.locale} size={18} focus={props.word} />
            </Animated.View>
          )}
        </View>
        {picture && !side && <IllustrationHint word={props.word} locale={props.locale} />}
        {props.collocations && props.collocations.length > 0 && (
          <Animated.View entering={riseIn(REVEAL.more)} style={styles.collocations}>
            <Text style={styles.collocLabel}>{t(props.locale, 'collocations')}</Text>
            <View style={styles.collocRow}>
              {props.collocations.map((c) => (
                <View key={sentenceText(c)} style={styles.collocChip}>
                  <Text style={styles.collocHanzi}>{sentenceText(c)}</Text>
                  <Text style={styles.collocGloss}>{c.gloss[props.locale]}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}
      </View>
    </ExerciseLayout>
  );
}

/** REVEAL is when, in ms after the card arrives, each layer of a new word shows: unhurried, but done in half a second. */
const REVEAL = { pinyin: 140, meaning: 240, example: 360, more: 440 };

const styles = StyleSheet.create({
  wordWithTag: { alignItems: 'flex-start', gap: SPACE.xs },
  sceneExplain: { color: SCENE_INK.ink, fontSize: 13, lineHeight: 18, marginTop: -2, marginBottom: SPACE.sm, paddingHorizontal: SPACE.xs },
  flexShrink: { flexShrink: 1 },
  showText: { fontSize: 15, fontWeight: '800', color: COLORS.sky, paddingVertical: SPACE.sm },
  collocations: { marginTop: SPACE.md, gap: SPACE.sm },
  collocLabel: { fontSize: 13, fontWeight: '900', color: UI.muted, letterSpacing: 0.5 },
  collocRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  collocChip: {
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderColor: UI.line,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  collocHanzi: { fontFamily: FONT.hanzi, fontSize: 17, fontWeight: '700' },
  collocGloss: { fontSize: 13, fontWeight: '600', color: UI.muted },
  bubbleWord: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  testWord: { alignItems: 'center', paddingVertical: SPACE.md },
  bubbleHanzi: { fontFamily: FONT.hanzi, fontSize: 30, fontWeight: '700' },
  muted: { color: UI.muted, fontSize: 15, fontWeight: '600' },
  listen: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: SPACE.lg, paddingVertical: SPACE.sm },
  chips: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginBottom: 10 },
  wordCard: {
    backgroundColor: UI.surface,
    borderRadius: 28,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: UI.line,
    overflow: 'hidden',
  },
  wordTop: { alignItems: 'center', paddingBottom: 14 },
  wordTopSide: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACE.md, paddingHorizontal: SPACE.md, gap: SPACE.md },
  picture: { alignSelf: 'stretch', alignItems: 'center', backgroundColor: UI.bg, paddingVertical: SPACE.sm, marginBottom: SPACE.sm },
  pictureSide: { alignSelf: 'auto', backgroundColor: 'transparent', paddingVertical: 0, marginBottom: 0 },
  wordText: { alignItems: 'center', paddingTop: 6, paddingHorizontal: SPACE.lg },
  wordTextSide: { flex: 1, alignItems: 'flex-start', paddingTop: 0, paddingHorizontal: 0 },
  cardPinyin: { fontSize: 17, lineHeight: 24, color: UI.primaryInk, fontWeight: '800' },
  cardHanzi: { fontSize: 40, lineHeight: 52, fontFamily: FONT.hanzi, fontWeight: '700' },
  cardMeaning: { fontSize: 17, lineHeight: 23, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  cardMeaningSide: { textAlign: 'left' },
  cardButtons: { flexDirection: 'row', gap: SPACE.md, alignItems: 'flex-end' },
  cardExample: { alignSelf: 'stretch', borderTopWidth: 1.5, borderTopColor: UI.line, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md },
  // A white card with a sky bar down its left edge: blue still says "grammar" without a block of colour (Hui 12-17).
  grammar: {
    borderRadius: RADIUS.xxl,
    borderWidth: 2,
    borderColor: UI.line,
    borderLeftWidth: 6,
    borderLeftColor: COLORS.sky,
    backgroundColor: UI.surface,
    overflow: 'hidden',
  },
  grammarHead: { paddingHorizontal: 18, paddingTop: 18, gap: SPACE.xs },
  grammarKicker: { color: UI.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  grammarTitle: { color: UI.ink, fontSize: 22, lineHeight: 30, fontWeight: '700' },
  grammarBody: { padding: 18, gap: SPACE.lg },
  pattern: { backgroundColor: UI.skySoft, borderRadius: RADIUS.lg, paddingVertical: SPACE.md, alignItems: 'center' },
  patternText: { fontFamily: FONT.hanzi, fontSize: 24, fontWeight: '800', color: COLORS.skyEdge },
  rule: { fontSize: 15, lineHeight: 24 },
  examples: { gap: 14 },
});
