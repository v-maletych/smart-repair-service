import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import { Button, Card, ErrorBox, Loading, Muted } from '@/components/ui';
import { colors, dateTime } from '@/utils/theme';

export default function Notifications() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => notificationApi.list(), refetchInterval: 15000 });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['notifications'] }); qc.invalidateQueries({ queryKey: ['unread'] }); };
  if (q.isLoading) return <Loading />;
  return (
    <FlatList data={q.data?.content ?? []} keyExtractor={(n) => String(n.id)}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { void q.refetch(); }} />}
      ListHeaderComponent={
        <View style={{ gap: 8 }}>
          {q.error ? <ErrorBox text={errorMessage(q.error)} /> : null}
          {(q.data?.content ?? []).some((n) => !n.read) &&
            <Button title="Позначити всі прочитаними" variant="outline" onPress={async () => { await notificationApi.readAll(); refresh(); }} />}
        </View>}
      ListEmptyComponent={<Card><Muted>Сповіщень поки немає</Muted></Card>}
      renderItem={({ item: n }) => (
        <Pressable onPress={async () => {
          if (!n.read) { await notificationApi.read(n.id).catch(() => {}); refresh(); }
          if (n.requestId) router.push(`/request/${n.requestId}`);
        }}>
          <Card style={!n.read ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}>
            <Text style={{ fontWeight: n.read ? '500' : '800', color: colors.text, fontSize: 15 }}>{n.title}</Text>
            {n.message ? <Text style={{ color: colors.text }}>{n.message}</Text> : null}
            <Muted>{dateTime(n.createdAt)}</Muted>
          </Card>
        </Pressable>
      )} />
  );
}
