import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { requestApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, ErrorBox, Loading, Muted, StatusBadge } from '@/components/ui';
import { colors, dateTime, FINAL_STATUSES } from '@/utils/theme';

const FILTERS = [
  { key: 'ACTIVE', label: 'Активні' }, { key: 'AWAITING_APPROVAL', label: 'Чекають рішення' },
  { key: 'ALL', label: 'Усі' }, { key: 'DONE', label: 'Завершені' },
] as const;

export default function Requests() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('ACTIVE');
  const q = useQuery({ queryKey: ['requests'], queryFn: () => requestApi.mine(), refetchInterval: 15000 });
  const rows = (q.data?.content ?? []).filter((r) =>
    filter === 'ALL' ? true : filter === 'ACTIVE' ? !FINAL_STATUSES.includes(r.status)
      : filter === 'DONE' ? FINAL_STATUSES.includes(r.status) : r.status === filter);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ padding: 12, gap: 8 }}>
        {FILTERS.map((f) => (
          <Pressable key={f.key} onPress={() => setFilter(f.key)}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
              backgroundColor: filter === f.key ? colors.primary : '#fff', borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: filter === f.key ? '#fff' : colors.text, fontWeight: '600' }}>{f.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {q.isLoading ? <Loading /> : (
        <FlatList data={rows} keyExtractor={(r) => String(r.id)}
          contentContainerStyle={{ padding: 12, paddingTop: 0, gap: 10 }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { void q.refetch(); }} />}
          ListHeaderComponent={q.error ? <ErrorBox text={errorMessage(q.error)} /> : undefined}
          ListEmptyComponent={
            <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Muted>Заявок немає</Muted>
              {user?.role === 'CLIENT' && <Button title="Створити заявку" onPress={() => router.push('/new')} />}
            </Card>
          }
          renderItem={({ item: r }) => (
            <Pressable onPress={() => router.push(`/request/${r.id}`)}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>{r.deviceName}</Text>
                  <StatusBadge status={r.status} />
                </View>
                <Text numberOfLines={2} style={{ color: colors.text }}>{r.problemDescription}</Text>
                <Muted>{r.number} · оновлено {dateTime(r.updatedAt)}</Muted>
                {r.status === 'AWAITING_APPROVAL' && user?.role === 'CLIENT' && (
                  <Text style={{ color: colors.warning, fontWeight: '700' }}>Потрібне ваше рішення щодо кошторису →</Text>
                )}
              </Card>
            </Pressable>
          )} />
      )}
    </View>
  );
}
