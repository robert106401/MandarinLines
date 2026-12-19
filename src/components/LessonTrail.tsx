import { View, StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useThemeStyle } from '../appearance/store';
import { Locale, type Lesson, type Unit } from '../content/types';
import { t } from '../i18n';
import { LessonState } from '../state/course';
import { COLORS, FONT, RADIUS, SPACE, ThemeStyle, UI } from '../theme';
import { fadeIn } from './motion';
import { Decor, PandaPose, PathDecor, PathPanda } from './pathArt';
import { Text } from './Text';
import { Press3D, SpeechBubble } from './ui';

/** NodeState is a lesson stop's look; it is the lesson's place in the course (done, tested out, next, locked). */
const NodeState = LessonState;
type NodeState = LessonState;

/** ROW is the vertical space each lesson stop takes on the path. */
const ROW = 140;
/**
 * TRAILS are the sideways offsets of each lesson stop. Units take turns through them,
 * so neighbouring units wind differently instead of repeating one curve.
 */
const TRAILS: readonly (readonly number[])[] = [
  [0, 55, 78, 45, -15, -62, -76],
  [-62, -20, 38, 74, 40, -18, -60],
  [0, 70, 0, -70, 0, 70, 0],
  [0, -55, -78, -45, 15, 62, 76],
  [-40, 40, 76, 40, -40, -76, -40],
  [62, 20, -38, -74, -40, 18, 60],
  [30, 76, 45, -30, -76, -45, 30],
  [0, -70, 0, 70, 0, -70, 0],
];
const POSES = Object.values(PandaPose);
const DECORS = Object.values(Decor);
const CHEERS = ['加油！', '你好！', '太好了！', '走吧！', '很好！'] as const;
/** MASCOT_HEIGHT is the panda plus its speech bubble, used to centre it on its row. */
const MASCOT_HEIGHT = 150;

/** Side is which edge of the path a piece of art leans against. */
const Side = { Left: 'left', Right: 'right' } as const;
type Side = (typeof Side)[keyof typeof Side];

/** UnitLook is one unit's trail shape and the art placed in the space the trail leaves open. */
type UnitLook = {
  offsets: readonly number[];
  mascot: { pose: PandaPose; cheer: string; row: number; side: Side };
  decor: { kind: Decor; row: number; side: Side } | null;
};

/** opposite returns the side away from a stop with the given offset. */
const awayFrom = (offset: number, fallback: Side): Side => {
  if (offset === 0) return fallback;
  return offset > 0 ? Side.Left : Side.Right;
};

/**
 * lookOf picks a unit's trail, mascot pose and scenery. The panda sits beside the stop that
 * swings furthest out, and the scenery beside the furthest stop at least two rows away.
 */
function lookOf(unit: Unit, ui: number): UnitLook {
  const trail = TRAILS[ui % TRAILS.length];
  const offsets = unit.lessons.map((_, i) => trail[i % trail.length]);
  const widest = (rows: number[]) => rows.reduce((a, b) => (Math.abs(offsets[b]) > Math.abs(offsets[a]) ? b : a));
  const rows = offsets.map((_, i) => i);
  const mascotRow = widest(rows);
  const mascotSide = awayFrom(offsets[mascotRow], Side.Left);
  const far = rows.filter((r) => Math.abs(r - mascotRow) >= 2);
  const decorRow = far.length ? widest(far) : -1;
  return {
    offsets,
    mascot: { pose: POSES[(ui * 3) % POSES.length], cheer: CHEERS[ui % CHEERS.length], row: mascotRow, side: mascotSide },
    decor:
      decorRow < 0
        ? null
        : {
            kind: DECORS[ui % DECORS.length],
            row: decorRow,
            side: awayFrom(offsets[decorRow], mascotSide === Side.Left ? Side.Right : Side.Left),
          },
  };
}
/** TRAIL_WIDTH is the drawing width of the trail, centred on the screen. */
const TRAIL_WIDTH = 320;
/** NODE_CENTER is how far below its row's top a lesson stop's circle centre sits (ring margin + half ring). */
const NODE_CENTER = 70;

/** TRAIL_ROW and TRAIL_NODE_CENTER let a screen work out where a lesson stop sits, to scroll it into view. */
export const TRAIL_ROW = ROW;
export const TRAIL_NODE_CENTER = NODE_CENTER;

/**
 * LessonTrail is one unit's lessons as a winding trail of round stops, with the panda and a piece of
 * scenery in the space the trail leaves open. It is the map layout of the home path and of the lines'
 * units (the Kids look), so a child meets the same trail on every line.
 */
export function LessonTrail(props: {
  unit: Unit;
  /** index is the unit's place in its course; it picks the trail shape, the panda's pose and the scenery. */
  index: number;
  /** done is how many of the unit's lessons are finished; that much of the trail is gold. */
  done: number;
  locale: Locale;
  stateOf: (lesson: Lesson) => LessonState;
  /** pressOf returns what a tap on the stop does, or undefined when it does nothing. */
  pressOf: (lesson: Lesson) => (() => void) | undefined;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const { unit, locale } = props;
  const refined = useThemeStyle() === ThemeStyle.Refined;
  const look = lookOf(unit, props.index);
  const height = unit.lessons.length * ROW + 20;
  const mascotTop = Math.min(Math.max(0, look.mascot.row * ROW + NODE_CENTER - MASCOT_HEIGHT / 2 - 10), height - MASCOT_HEIGHT);
  return (
    <View style={[styles.path, { height }]} onLayout={props.onLayout}>
      <Trail offsets={look.offsets} doneCount={props.done} />
      {unit.lessons.map((lesson, i) => (
        <LessonNode
          key={lesson.id}
          lesson={lesson}
          locale={locale}
          state={props.stateOf(lesson)}
          review={lesson.teaches.length === 0}
          offset={look.offsets[i]}
          onPress={props.pressOf(lesson)}
        />
      ))}
      {!refined && (
        <View style={[styles.mascot, { top: mascotTop, [look.mascot.side]: 0 }]}>
          <View style={styles.cheer}>
            <SpeechBubble>
              <Text style={styles.cheerText}>{look.mascot.cheer}</Text>
            </SpeechBubble>
          </View>
          <PathPanda pose={look.mascot.pose} emblem={unit.emblem} />
        </View>
      )}
      {!refined && look.decor && (
        <View style={[styles.decor, { top: look.decor.row * ROW + 30, [look.decor.side]: 6 }]}>
          <PathDecor kind={look.decor.kind} />
        </View>
      )}
    </View>
  );
}

/** Trail draws the winding dotted road that links the lesson stops; the walked part is gold. */
function Trail(props: { offsets: readonly number[]; doneCount: number }) {
  const count = props.offsets.length;
  const point = (i: number) => ({ x: TRAIL_WIDTH / 2 + props.offsets[i], y: i * ROW + NODE_CENTER });
  const segment = (i: number) => {
    const a = point(i);
    const b = point(i + 1);
    const my = (a.y + b.y) / 2;
    return `M${a.x} ${a.y} C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`;
  };
  return (
    <Svg width={TRAIL_WIDTH} height={count * ROW} style={styles.trail}>
      {Array.from({ length: count - 1 }, (_, i) => (
        <Path
          key={i}
          d={segment(i)}
          stroke={i < props.doneCount ? COLORS.gold : COLORS.locked}
          strokeWidth={10}
          strokeDasharray="2 16"
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </Svg>
  );
}

const NODE_COLORS: Record<NodeState, { bg: string; edge: string; icon: string }> = {
  done: { bg: COLORS.gold, edge: COLORS.goldEdge, icon: '#fff' },
  current: { bg: UI.primary, edge: UI.primaryEdge, icon: '#fff' },
  skipped: { bg: UI.primarySoft, edge: UI.primaryLine, icon: UI.primaryEdge },
  locked: { bg: UI.locked, edge: UI.lockedEdge, icon: '#B7AFA3' },
};

/** LessonNode is one round stop on the path, with its title and start action. */
function LessonNode(props: {
  lesson: Lesson;
  locale: Locale;
  state: NodeState;
  review: boolean;
  offset: number;
  /** onPress starts the lesson, or offers a jump test past a locked one; without it the stop does nothing. */
  onPress?: () => void;
}) {
  const c = NODE_COLORS[props.state];
  const current = props.state === NodeState.Current;
  return (
    <View style={[styles.node, { transform: [{ translateX: props.offset }] }]}>
      {current && (
        <Animated.View entering={fadeIn(300)} style={styles.startTip}>
          <Text style={styles.startText}>{t(props.locale, 'start')}</Text>
          <View style={styles.startArrow} />
        </Animated.View>
      )}
      <View style={[styles.ring, current && styles.ringOn]}>
        <Press3D
          label={props.lesson.title[props.locale]}
          disabled={!props.onPress}
          onPress={props.onPress ?? (() => undefined)}
          bg={c.bg}
          edge={c.edge}
          radius={40}
        >
          <View style={styles.circle}>
            <NodeIcon state={props.state} review={props.review} color={c.icon} />
          </View>
        </Press3D>
      </View>
      <Text style={[styles.nodeLabel, props.state === NodeState.Locked && { color: UI.muted }]}>
        {props.lesson.title[props.locale]}
      </Text>
    </View>
  );
}

function NodeIcon(props: { state: NodeState; review: boolean; color: string }) {
  if (props.state === NodeState.Done || props.state === NodeState.Skipped) {
    return (
      <Svg width={36} height={36} viewBox="0 0 24 24">
        <Path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke={props.color}
          strokeWidth={3.4}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (props.review) {
    return (
      <Svg width={36} height={36} viewBox="0 0 24 24">
        <Path
          d="M7 4h10v4a5 5 0 0 1-10 0z M5 5H3v2a3 3 0 0 0 4 3 M19 5h2v2a3 3 0 0 1-4 3 M10 14h4v3h-4z M8 20h8v-3H8z"
          fill={props.color}
        />
      </Svg>
    );
  }
  return (
    <Svg width={36} height={36} viewBox="0 0 24 24">
      <Path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" fill={props.color} />
      <Circle cx={9.5} cy={9.5} r={1.2} fill="#ffffff66" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  trail: { position: 'absolute', top: 0, left: '50%', marginLeft: -TRAIL_WIDTH / 2 },
  node: { alignItems: 'center', width: 150, height: ROW, justifyContent: 'flex-start' },
  ring: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', marginTop: SPACE.xxl },
  ringOn: { borderWidth: 6, borderColor: UI.primarySoft },
  circle: { width: 72, height: 64, alignItems: 'center', justifyContent: 'center' },
  nodeLabel: {
    marginTop: SPACE.xxs,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    backgroundColor: UI.bg,
    paddingHorizontal: 6,
    borderRadius: RADIUS.sm,
  },
  startTip: {
    position: 'absolute',
    top: -2,
    zIndex: 2,
    backgroundColor: UI.surface,
    borderWidth: 2,
    borderColor: UI.line,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 5,
    alignItems: 'center',
  },
  startText: { color: UI.primaryInk, fontWeight: '900', fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase' },
  startArrow: {
    position: 'absolute',
    bottom: -7,
    width: 12,
    height: 12,
    backgroundColor: UI.surface,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: UI.line,
    transform: [{ rotate: '45deg' }],
  },
  mascot: { position: 'absolute', alignItems: 'center' },
  cheer: { marginBottom: -4 },
  cheerText: { fontFamily: FONT.hanzi, fontWeight: '800', fontSize: 15, color: UI.primaryInk },
  decor: { position: 'absolute' },
  path: { alignItems: 'center', marginTop: SPACE.xxl },
});
