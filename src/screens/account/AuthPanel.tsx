import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { accounts, continueWithEmail, type AuthError, type AuthResult } from '../../account/account';
import { at, errorText } from '../../account/strings';
import { Text } from '../../components/Text';
import { Button, Press3D } from '../../components/ui';
import type { Locale } from '../../content/types';
import { COLORS, SCRIM, UI, RADIUS, SPACE } from '../../theme';
import { SHEET_IN } from '../../components/motion';

/** Notice is the one message under a form: a failure to explain, or confirmation that the reset email went out. */
type Notice = { kind: 'error'; error: AuthError } | { kind: 'sent' };

/** AuthRun is the state of the account action in flight, shared by every sign-in button on a screen. */
type AuthRun = { busy: boolean; notice: Notice | null };

/** useAuthRun runs one account action at a time and keeps its outcome to show under the buttons. */
function useAuthRun() {
  const [state, setState] = useState<AuthRun>({ busy: false, notice: null });
  const run = async (action: () => Promise<AuthResult>, onOk: Notice | null = null) => {
    setState({ busy: true, notice: null });
    const result = await action();
    setState({ busy: false, notice: result.ok ? onOk : { kind: 'error', error: result.error } });
  };
  return { ...state, run, clear: () => setState({ busy: false, notice: null }) };
}

/**
 * AuthOptions is the short way in: Google (where it is wired up) and email, with the reason a
 * Google attempt failed underneath. Nothing here contacts Google until the learner taps it.
 */
export function AuthOptions(props: { locale: Locale; onEmail: () => void }) {
  const { locale } = props;
  const auth = useAuthRun();
  return (
    <View style={styles.options}>
      {accounts.googleAvailable && (
        <GoogleButton locale={locale} disabled={auth.busy} onPress={() => auth.run(() => accounts.signInWithGoogle())} />
      )}
      <Press3D label={at(locale, 'emailCta')} onPress={props.onEmail} disabled={auth.busy} bg={UI.surface} edge={UI.lineEdge}>
        <View style={styles.provider}>
          <MailMark />
          <Text style={styles.providerText}>{at(locale, 'emailCta')}</Text>
        </View>
      </Press3D>
      {auth.notice?.kind === 'error' && <NoticeText locale={locale} notice={auth.notice} />}
    </View>
  );
}

/**
 * AuthSheet slides one account form up over any screen: Google (when asked for), then email and
 * password with a single Continue that signs in or signs up as needed. Forgot password swaps in the
 * reset form. The host stops rendering it once the learner is signed in.
 */
export function AuthSheet(props: { locale: Locale; google: boolean; onClose: () => void }) {
  const { locale } = props;
  const [reset, setReset] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const auth = useAuthRun();
  const ready = email.includes('@') && (reset || password.length > 0);
  const submit = () =>
    reset ? auth.run(() => accounts.sendPasswordReset(email), { kind: 'sent' }) : auth.run(() => continueWithEmail(email, password));
  const toggleReset = () => {
    setReset(!reset);
    auth.clear();
  };

  return (
    <BottomSheet locale={locale} onClose={props.onClose}>
      <View style={styles.heading}>
        <Text style={styles.title} accessibilityRole="header">
          {at(locale, reset ? 'resetTitle' : 'emailCta')}
        </Text>
        <Text style={styles.hint}>{at(locale, reset ? 'resetHint' : 'emailHint')}</Text>
      </View>

      {!reset && props.google && accounts.googleAvailable && (
        <>
          <GoogleButton locale={locale} disabled={auth.busy} onPress={() => auth.run(() => accounts.signInWithGoogle())} />
          <View style={styles.orRow}>
            <View style={styles.rule} />
            <Text style={styles.or}>{at(locale, 'or')}</Text>
            <View style={styles.rule} />
          </View>
        </>
      )}

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder={at(locale, 'email')}
        placeholderTextColor={UI.muted}
        autoCapitalize="none"
        autoComplete="email"
        inputMode="email"
        style={styles.input}
      />
      {!reset && (
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={at(locale, 'password')}
          placeholderTextColor={UI.muted}
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={() => ready && submit()}
          style={styles.input}
        />
      )}

      {auth.notice && <NoticeText locale={locale} notice={auth.notice} />}
      <Button label={at(locale, reset ? 'sendLink' : 'continue')} onPress={submit} disabled={auth.busy || !ready} />

      <View style={styles.links}>
        <Link label={at(locale, reset ? 'backToSignIn' : 'forgot')} tone="muted" onPress={toggleReset} />
      </View>
    </BottomSheet>
  );
}

/** BottomSheet slides its content up from the bottom over a dimmed screen; tapping the dim closes it. */
export function BottomSheet(props: { locale: Locale; onClose: () => void; children: ReactNode }) {
  return (
    <View style={styles.overlay}>
      <Animated.View entering={FadeIn} style={StyleSheet.absoluteFill}>
        <Pressable accessibilityRole="button" accessibilityLabel={at(props.locale, 'close')} style={styles.dim} onPress={props.onClose} />
      </Animated.View>
      <Animated.View entering={SHEET_IN} style={styles.sheet}>
        <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
          <View style={styles.grab} />
          {props.children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function NoticeText(props: { locale: Locale; notice: Notice }) {
  const { notice } = props;
  return (
    <Text style={[styles.notice, notice.kind === 'sent' ? styles.noticeOk : styles.noticeBad]}>
      {notice.kind === 'sent' ? at(props.locale, 'linkSent') : errorText(props.locale, notice.error)}
    </Text>
  );
}

/** Link is a quiet text action under a form. */
export function Link(props: { label: string; onPress: () => void; tone?: 'muted' | 'bad' }) {
  const color = props.tone === 'bad' ? COLORS.badEdge : props.tone === 'muted' ? UI.muted : UI.primaryEdge;
  return (
    <Pressable accessibilityRole="button" onPress={props.onPress} hitSlop={13}>
      <Text style={[styles.link, { color }]}>{props.label}</Text>
    </Pressable>
  );
}

function GoogleButton(props: { locale: Locale; disabled: boolean; onPress: () => void }) {
  return (
    <Press3D label={at(props.locale, 'google')} onPress={props.onPress} disabled={props.disabled} bg={UI.surface} edge={UI.lineEdge}>
      <View style={styles.provider}>
        <GoogleMark />
        <Text style={styles.providerText}>{at(props.locale, 'google')}</Text>
      </View>
    </Press3D>
  );
}

/** GoogleMark is Google's four-colour "G", which Google's branding rules ask sign-in buttons to show. It is drawn locally, not fetched. */
function GoogleMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

function MailMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M3.5 6.5h17v11h-17z" stroke={UI.ink} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      <Path d="M4 7l8 6 8-6" stroke={UI.ink} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  options: { gap: 10 },
  provider: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  providerText: { fontSize: 15, fontWeight: '700', color: UI.ink },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 30 },
  dim: { flex: 1, backgroundColor: SCRIM },
  sheet: {
    backgroundColor: UI.sheet,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    width: '100%',
    maxWidth: 560,
    maxHeight: '92%',
    alignSelf: 'center',
  },
  sheetBody: { paddingHorizontal: SPACE.xl, paddingTop: 10, paddingBottom: 22, gap: SPACE.md },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: UI.lineEdge, alignSelf: 'center', marginBottom: SPACE.xs },
  heading: { gap: SPACE.xs },
  title: { fontSize: 22, fontWeight: '800', color: UI.ink },
  hint: { fontSize: 14, lineHeight: 20, color: UI.muted },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rule: { flex: 1, height: 1, backgroundColor: UI.line },
  or: { fontSize: 13, fontWeight: '700', color: UI.muted, textTransform: 'uppercase' },
  input: {
    height: 50,
    borderWidth: 1.5,
    borderColor: UI.line,
    borderRadius: RADIUS.md,
    backgroundColor: UI.surface,
    paddingHorizontal: 14,
    fontSize: 15,
    color: UI.ink,
  },
  notice: { fontSize: 14, fontWeight: '600', paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm, borderRadius: RADIUS.md },
  noticeOk: { color: UI.goodInk, backgroundColor: UI.goodSoft },
  noticeBad: { color: UI.badInk, backgroundColor: UI.badSoft },
  links: { alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.xxs },
  link: { fontSize: 15, fontWeight: '700' },
});
