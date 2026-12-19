import { StyleSheet, View } from 'react-native';
import { hasPicture, WordPicture } from '../../components/pictures';
import { SceneWordTag } from '../../components/SceneWordTag';
import { Text } from '../../components/Text';
import { Sheet } from '../../components/Sheet';
import { SentenceView, SpeakButton } from '../../components/ui';
import { unitNumber } from '../../content/course';
import type { Locale, Unit } from '../../content/types';
import { getWord, type WordId } from '../../content/words';
import { UI, SPACE, RADIUS } from '../../theme';
import { pt } from '../placement/copy';
import { exampleOf, wordHome } from './wordShelves';

/** unitPlace names a unit for the preview: "HSK 3 · Unit 4" in the main course, the scene title on a line. */
function unitPlace(locale: Locale, unit: Unit): string {
  const n = unitNumber(unit);
  return n === undefined ? unit.title[locale] : `HSK ${unit.level} · ${pt(locale, 'unitN', { n })}`;
}

/**
 * WordPreview lets a learner look at a word they have not reached yet instead of finding it
 * greyed out and dead: its picture, sound, meaning and example, and the lesson that teaches it.
 */
export function WordPreview(props: { word: WordId; locale: Locale; onClose: () => void }) {
  const { locale } = props;
  const w = getWord(props.word);
  const home = wordHome(props.word);
  const example = exampleOf(props.word);
  return (
    <Sheet locale={locale} title={pt(locale, 'notLearnedYet')} onClose={props.onClose}>
      <View style={styles.head}>
        {hasPicture(props.word) && <WordPicture word={props.word} width={88} />}
        <View style={styles.words}>
          <Text style={styles.pinyin}>{w.pinyin}</Text>
          <Text style={styles.hanzi}>{w.hanzi}</Text>
          <Text style={styles.meaning}>{w.gloss[locale]}</Text>
          {w.scene ? <SceneWordTag locale={locale} /> : <Text style={styles.level}>HSK {w.level}</Text>}
        </View>
        <SpeakButton text={w.hanzi} size={44} />
      </View>
      {example && (
        <View style={styles.example}>
          <SentenceView sentence={example} locale={locale} size={20} />
        </View>
      )}
      {home && (
        <Text style={styles.where}>
          {pt(locale, 'learnIn', { where: unitPlace(locale, home.unit), n: home.number, title: home.lesson.title[locale] })}
        </Text>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  words: { flex: 1, gap: SPACE.xxs, alignItems: 'flex-start' },
  pinyin: { fontSize: 15, color: UI.muted },
  hanzi: { fontSize: 34, fontWeight: '800', color: UI.ink },
  meaning: { fontSize: 15, color: UI.ink },
  level: { fontSize: 13, fontWeight: '700', color: UI.muted },
  example: { borderRadius: RADIUS.lg, borderWidth: 1, borderColor: UI.line, backgroundColor: UI.surface, padding: SPACE.md },
  where: { fontSize: 14, lineHeight: 20, color: UI.muted },
});
