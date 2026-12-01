import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { errorMessage } from '@/api/client';
import { Button, ErrorBox, Field } from '@/components/ui';
import { colors } from '@/utils/theme';

export default function Register() {
  const { register } = useAuth();
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const submit = async () => {
    const e: Record<string, string> = {};
    if (f.fullName.trim().length < 2) e.fullName = 'Мінімум 2 символи';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Невірний email';
    if (f.phone && !/^\+?[0-9 ()-]{7,20}$/.test(f.phone)) e.phone = 'Невірний номер';
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,100}$/.test(f.password)) e.password = 'Мінімум 8 символів, літера та цифра';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true); setError(null);
    try {
      await register({ fullName: f.fullName.trim(), email: f.email.trim(), password: f.password, phone: f.phone || undefined });
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>Реєстрація</Text>
        <ErrorBox text={error} />
        <Field label="Ім'я та прізвище" value={f.fullName} onChangeText={set('fullName')} error={errors.fullName} />
        <Field label="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" error={errors.email} />
        <Field label="Телефон" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+380..." error={errors.phone} />
        <Field label="Пароль" value={f.password} onChangeText={set('password')} secureTextEntry error={errors.password} />
        <Button title="Створити акаунт" onPress={submit} loading={busy} />
        <Link href="/login" style={{ textAlign: 'center', color: colors.primary, padding: 8 }}>Вже є акаунт? Увійти</Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
