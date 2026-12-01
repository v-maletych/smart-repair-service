import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/auth/AuthContext';
import { errorMessage } from '@/api/client';
import { Button, ErrorBox, Field, Muted } from '@/components/ui';
import { colors } from '@/utils/theme';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Введіть коректний email');
    if (!password) return setError('Введіть пароль');
    setBusy(true);
    try { await login(email, password); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Ionicons name="construct" size={56} color={colors.primary} />
          <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text }}>Smart Repair</Text>
          <Muted>Ремонт техніки без дзвінків</Muted>
        </View>
        <ErrorBox text={error} />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
          autoComplete="email" textContentType="emailAddress" placeholder="you@example.com" />
        <Field label="Пароль" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password"
          onSubmitEditing={submit} />
        <Button title="Увійти" onPress={submit} loading={busy} />
        <Link href="/register" style={{ textAlign: 'center', color: colors.primary, fontSize: 15, padding: 8 }}>
          Немає акаунта? Зареєструватися
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
