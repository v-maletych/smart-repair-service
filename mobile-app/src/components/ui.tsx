import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { colors, STATUS_COLOR, STATUS_LABEL } from '@/utils/theme';
import type { RequestStatus } from '@/api/types';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

type Variant = 'primary' | 'outline' | 'danger' | 'success';
export function Button({ title, onPress, variant = 'primary', disabled, loading, icon }: {
  title: string; onPress: () => void; variant?: Variant; disabled?: boolean; loading?: boolean; icon?: ReactNode;
}) {
  const bg = { primary: colors.primary, outline: 'transparent', danger: colors.danger, success: colors.success }[variant];
  const fg = variant === 'outline' ? colors.primary : '#fff';
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary }]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={s.row}>{icon}<Text style={[s.buttonText, { color: fg }]}>{title}</Text></View>
      )}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} {...props}
        style={[s.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, error && { borderColor: colors.danger }]} />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function ErrorBox({ text }: { text?: string | null }) {
  if (!text) return null;
  return <View style={s.errorBox}><Text style={{ color: colors.danger }}>{text}</Text></View>;
}

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <View style={[s.badge, { backgroundColor: STATUS_COLOR[status] }]}>
      <Text style={s.badgeText}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={{ padding: 40 }}><ActivityIndicator size="large" color={colors.primary} /></View>;
}

export const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: { minHeight: 50, borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  label: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
    fontSize: 16, backgroundColor: '#fff', color: colors.text },
  error: { color: colors.danger, fontSize: 12 },
  errorBox: { backgroundColor: '#fdecea', borderRadius: 10, padding: 12 },
  badge: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
});
