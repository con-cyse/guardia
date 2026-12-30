import { type ComponentRef, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, type TextInputProps, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, spacing, touchTarget, type, weight } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tone = 'info' | 'success' | 'warning' | 'danger';
export type ControlRef = ComponentRef<typeof View>;

function focus(target: ControlRef | null) {
  if (!target) return;
  if (Platform.OS === 'web') target.focus();
  else if (Platform.OS === 'android') {
    target.focus();
    // TalkBack tracks accessibility focus separately from keyboard focus.
    AccessibilityInfo.sendAccessibilityEvent(target, 'viewHoverEnter');
  } else AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}

export function UiText({ children, variant = 'body', muted = false }: {
  children: ReactNode; variant?: keyof typeof type; muted?: boolean;
}) {
  const colors = useTheme();
  return <Text accessibilityRole={variant === 'title' || variant === 'display' ? 'header' : undefined}
    style={{ color: muted ? colors.muted : colors.text, fontSize: type[variant].size,
      lineHeight: type[variant].lineHeight, fontWeight: variant === 'body' || variant === 'caption' ? weight.regular : weight.semibold }}>
    {children}
  </Text>;
}

export function Button({ label, onPress, disabled = false, variant = 'primary', selected, controlRef }: {
  label: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' | 'danger';
  selected?: boolean; controlRef?: Ref<ControlRef>;
}) {
  const colors = useTheme();
  const [focused, setFocused] = useState(false);
  const background = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.dangerSoft : colors.surface;
  const foreground = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.danger : colors.text;
  return <Pressable ref={controlRef} accessibilityRole="button" accessibilityState={{ disabled, selected }}
    disabled={disabled} onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.control, { backgroundColor: background,
      borderColor: focused ? colors.focus : selected ? colors.primary : colors.border,
      borderWidth: selected ? 3 : 2, opacity: disabled ? 0.55 : pressed ? 0.8 : 1 },
    focused && { outlineColor: colors.focus, outlineWidth: 2 }]}>
    <Text style={[styles.label, { color: foreground, textAlign: 'center' }]}>{label}</Text>
  </Pressable>;
}

export function Field({ label, description, error, ...input }: TextInputProps & {
  label: string; description?: string; error?: string;
}) {
  const colors = useTheme();
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}>
    <UiText variant="label">{label}</UiText>
    <TextInput {...input} accessibilityLabel={input.accessibilityLabel ?? label}
      accessibilityHint={[input.accessibilityHint, description, error].filter(Boolean).join('. ') || undefined}
      placeholderTextColor={colors.muted}
      onFocus={(event) => { setFocused(true); input.onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); input.onBlur?.(event); }}
      style={[styles.control, styles.input, { color: colors.text, backgroundColor: colors.surface,
        borderColor: error ? colors.danger : focused ? colors.focus : colors.border },
      focused && { outlineColor: colors.focus, outlineWidth: 2 }, input.style]} />
    {description ? <UiText variant="caption" muted>{description}</UiText> : null}
    {error ? <Announcement message={error} tone="danger" /> : null}
  </View>;
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  const colors = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    {title ? <UiText variant="title">{title}</UiText> : null}
    {children}
  </View>;
}

export function ProgressBar({ label, value, maximum, valueText }: {
  label: string; value: number; maximum: number; valueText: string;
}) {
  const colors = useTheme();
  const boundedValue = Math.max(0, Math.min(value, maximum));
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: maximum, now: boundedValue, text: valueText }}
    style={[styles.progressTrack, { backgroundColor: colors.track }]}>
    <View style={[styles.progressFill, { width: `${maximum ? boundedValue / maximum * 100 : 0}%`, backgroundColor: colors.primary }]} />
  </View>;
}

function useTone(tone: Tone) {
  const colors = useTheme();
  return tone === 'info' ? [colors.primarySoft, colors.primary] : [colors[`${tone}Soft`], colors[tone]];
}

export function Badge({ label, tone = 'info' }: { label: string; tone?: Tone }) {
  const [backgroundColor, color] = useTone(tone);
  return <Text style={[styles.badge, { backgroundColor, color }]}>{label}</Text>;
}

function Announcement({ message, tone }: { message: string; tone: Tone }) {
  const [, color] = useTone(tone);
  useEffect(() => {
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return <Text aria-live={Platform.OS === 'web' ? 'polite' : undefined} style={[styles.body, { color }]}>{message}</Text>;
}

export function Banner({ message, tone = 'info' }: { message: string; tone?: Tone }) {
  const [backgroundColor] = useTone(tone);
  return <View style={[styles.banner, { backgroundColor }]}><Announcement message={message} tone={tone} /></View>;
}

export function SettingRow({ label, description, onPress }: {
  label: string; description?: string; onPress: () => void;
}) {
  const colors = useTheme();
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={description}
    onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.row, { borderColor: focused ? colors.focus : colors.border,
      backgroundColor: pressed ? colors.subtle : colors.surface },
    focused && { outlineColor: colors.focus, outlineWidth: 2 }]}>
    <View style={styles.rowText}>
      <UiText variant="label">{label}</UiText>
      {description ? <UiText variant="caption" muted>{description}</UiText> : null}
    </View>
    <Text aria-hidden style={{ color: colors.muted }}>›</Text>
  </Pressable>;
}

export function Dialog({ visible, title, children, onClose, returnFocusRef }: {
  visible: boolean; title: string; children: ReactNode; onClose: () => void;
  returnFocusRef: { readonly current: ControlRef | null };
}) {
  const heading = useRef<ControlRef>(null);
  const wasVisible = useRef(false);
  const pendingFocus = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (visible) {
      wasVisible.current = true;
      if (Platform.OS === 'android') {
        pendingFocus.current = setTimeout(() => focus(heading.current), 350);
      }
    } else if (wasVisible.current && Platform.OS !== 'ios') {
      wasVisible.current = false;
      // Android switches accessibility windows after the visibility update.
      pendingFocus.current = setTimeout(() => focus(returnFocusRef.current), Platform.OS === 'android' ? 250 : 0);
    }
    return () => clearTimeout(pendingFocus.current);
  }, [visible, returnFocusRef]);

  const colors = useTheme();
  return <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}
    onShow={() => {
      if (Platform.OS === 'android') return;
      focus(heading.current);
    }}
    onDismiss={() => { if (Platform.OS === 'ios') { wasVisible.current = false; focus(returnFocusRef.current); } }}>
    <SafeAreaView style={styles.overlay}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.dialogContainer}>
        <ScrollView contentContainerStyle={styles.dialogScroll} keyboardShouldPersistTaps="handled">
          <View accessibilityViewIsModal aria-modal accessibilityRole={Platform.OS === 'web' ? undefined : 'none'}
            role={Platform.OS === 'web' ? 'dialog' : undefined} aria-label={Platform.OS === 'web' ? title : undefined}
            style={[styles.card, styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={title}
              focusable={Platform.OS === 'android'} tabIndex={Platform.OS === 'web' ? -1 : undefined}>
              <Text style={{ color: colors.text, fontSize: type.title.size, lineHeight: type.title.lineHeight, fontWeight: weight.semibold }}>
                {title}
              </Text>
            </View>
            {children}
            <Button label="Close" variant="secondary" onPress={onClose} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  body: { fontSize: type.body.size, lineHeight: type.body.lineHeight },
  label: { fontSize: type.label.size, lineHeight: type.label.lineHeight, fontWeight: weight.semibold },
  control: { minHeight: touchTarget, minWidth: touchTarget, borderWidth: 2, borderRadius: radius.control,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, justifyContent: 'center' },
  field: { gap: spacing.xs },
  input: { fontSize: type.body.size, lineHeight: type.body.lineHeight },
  card: { borderWidth: 1, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md },
  badge: { alignSelf: 'flex-start', maxWidth: '100%', borderRadius: radius.pill, paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs, fontSize: type.caption.size, lineHeight: type.caption.lineHeight, fontWeight: weight.semibold },
  banner: { borderRadius: radius.control, padding: spacing.md },
  progressTrack: { height: 10, borderRadius: radius.pill, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touchTarget,
    borderWidth: 2, borderRadius: radius.control, padding: spacing.md },
  rowText: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  dialogContainer: { flex: 1 },
  dialogScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  dialog: { width: '100%', maxWidth: 480, alignSelf: 'center' },
});
