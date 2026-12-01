import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authApi } from '@/api/endpoints';
import { API_URL, errorMessage } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, ErrorBox, Field, Muted, Title } from '@/components/ui';
import { colors } from '@/utils/theme';

const ROLE = { CLIENT: 'Клієнт', TECHNICIAN: 'Майстер', ADMIN: 'Адміністратор' } as const;

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true); setMsg(null); setError(null);
    try { setUser(await authApi.updateMe({ fullName: fullName.trim(), phone: phone || undefined })); setMsg('Збережено'); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Card style={{ alignItems: 'center' }}>
        <Ionicons name="person-circle" size={64} color={colors.primary} />
        <Title>{user?.fullName}</Title>
        <Muted>{user?.email} · {user && ROLE[user.role]}</Muted>
      </Card>
      {user?.role !== 'CLIENT' && (
        <Card><Text style={{ color: colors.text }}>
          Мобільний застосунок призначений для клієнтів. Робоче місце майстра й адміністратора — у Web-версії.
        </Text></Card>
      )}
      {user?.role === 'CLIENT' && (
        <Button title="Мої пристрої" variant="outline" icon={<Ionicons name="phone-portrait" size={18} color={colors.primary} />}
          onPress={() => router.push('/devices')} />
      )}
      <Card>
        <Title>Особисті дані</Title>
        <ErrorBox text={error} />
        {msg ? <Text style={{ color: colors.success }}>{msg}</Text> : null}
        <Field label="Ім'я та прізвище" value={fullName} onChangeText={setFullName} />
        <Field label="Телефон" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Button title="Зберегти" onPress={save} loading={busy} disabled={fullName.trim().length < 2} />
      </Card>
      <Button title="Вийти" variant="danger" onPress={() => { void logout(); router.replace('/login'); }} />
      <Muted style={{ textAlign: 'center' }}>Сервер: {API_URL}</Muted>
    </ScrollView>
  );
}
