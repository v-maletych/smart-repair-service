import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { deviceApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import { Card, ErrorBox, Loading, Muted, StatusBadge, Title } from '@/components/ui';
import { colors, dateTime, DEVICE_TYPE_LABEL } from '@/utils/theme';

export default function DeviceScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const q = useQuery({ queryKey: ['device', id], queryFn: () => deviceApi.get(id) });
  if (q.isLoading) return <Loading />;
  if (!q.data) return <View style={{ padding: 16 }}><ErrorBox text={errorMessage(q.error)} /></View>;
  const { device: d, repairs } = q.data;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Stack.Screen options={{ title: `${d.brand} ${d.model}` }} />
      <Card>
        <Title>{d.brand} {d.model}</Title>
        <Muted>{DEVICE_TYPE_LABEL[d.deviceType]} · S/N {d.serialNumber ?? '—'}</Muted>
      </Card>
      <Title>Історія ремонтів ({repairs.length})</Title>
      {repairs.length === 0 && <Card><Muted>Ремонтів ще не було</Muted></Card>}
      {repairs.map((r) => (
        <Pressable key={r.requestId} onPress={() => router.push(`/request/${r.requestId}`)}>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{r.number}</Text>
              <StatusBadge status={r.status} />
            </View>
            <Text numberOfLines={2} style={{ color: colors.text }}>{r.problemDescription}</Text>
            <Muted>{dateTime(r.createdAt)}</Muted>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}
