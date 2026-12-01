import { FlatList, Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { deviceApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import { Card, ErrorBox, Loading, Muted } from '@/components/ui';
import { colors, DEVICE_TYPE_LABEL } from '@/utils/theme';

export default function Devices() {
  const q = useQuery({ queryKey: ['devices'], queryFn: deviceApi.list });
  if (q.isLoading) return <Loading />;
  return (
    <FlatList data={q.data ?? []} keyExtractor={(d) => String(d.id)} contentContainerStyle={{ padding: 16, gap: 10 }}
      ListHeaderComponent={q.error ? <ErrorBox text={errorMessage(q.error)} /> : <Muted>Новий пристрій можна додати під час створення заявки</Muted>}
      renderItem={({ item: d }) => (
        <Pressable onPress={() => router.push(`/device/${d.id}`)}>
          <Card>
            <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>{d.brand} {d.model}</Text>
            <Muted>{DEVICE_TYPE_LABEL[d.deviceType]} · S/N {d.serialNumber ?? '—'}</Muted>
          </Card>
        </Pressable>
      )} />
  );
}
