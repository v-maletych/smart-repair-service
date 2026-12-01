import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { estimateApi, requestApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import type { Estimate } from '@/api/types';
import { Button, Card, ErrorBox, Loading, Muted, StatusBadge, Title } from '@/components/ui';
import { ConfirmModal } from '@/components/ConfirmModal';
import { AuthImage } from '@/components/AuthImage';
import { Timeline } from '@/components/Timeline';
import { pickPhotos } from '@/components/PhotoPicker';
import { colors, dateTime, FAULT_LABEL, money } from '@/utils/theme';

type Dialog = 'approve' | 'reject' | 'cancel' | null;

export default function RequestScreen() {
  const { id, uploadFailed } = useLocalSearchParams<{ id: string; uploadFailed?: string }>();
  const requestId = Number(id);
  const qc = useQueryClient();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [error, setError] = useState<string | null>(
    uploadFailed && uploadFailed !== '0' ? `Не вдалося завантажити фото: ${uploadFailed}` : null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showOld, setShowOld] = useState(false);

  // refetch every 15 s: status changes made by the technician in the web app appear here
  const q = useQuery({ queryKey: ['request', requestId], queryFn: () => requestApi.get(requestId), refetchInterval: 15000 });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['request', requestId] });
    qc.invalidateQueries({ queryKey: ['requests'] });
    qc.invalidateQueries({ queryKey: ['unread'] });
  };
  const run = useMutation({
    mutationFn: async ({ kind, comment, estimate }: { kind: Dialog; comment: string; estimate?: Estimate }) => {
      if (kind === 'approve' && estimate) await estimateApi.approve(estimate.id);
      if (kind === 'reject' && estimate) await estimateApi.reject(estimate.id, comment);
      if (kind === 'cancel') await requestApi.cancel(requestId, comment || undefined);
      return kind;
    },
    onSuccess: (kind) => {
      setDialog(null); setError(null);
      setNotice(kind === 'approve' ? 'Кошторис погоджено. Майстер розпочне ремонт.'
        : kind === 'reject' ? 'Кошторис відхилено. Майстер підготує новий варіант.' : 'Заявку скасовано.');
      refresh();
    },
    onError: (e) => { setDialog(null); setError(errorMessage(e)); refresh(); },
  });
  const upload = async (source: 'camera' | 'library') => {
    const photos = await pickPhotos(source, 5);
    if (typeof photos === 'string') return setError(photos);
    try {
      for (const p of photos) await requestApi.upload(requestId, p);
      if (photos.length) setNotice('Фото додано');
    } catch (e) { setError(errorMessage(e)); }
    refresh();
  };

  if (q.isLoading) return <Loading />;
  if (!q.data) return <View style={{ padding: 16 }}><ErrorBox text={errorMessage(q.error)} /></View>;
  const r = q.data;
  const can = (a: string) => r.allowedActions.includes(a);
  const [current, ...older] = r.estimates;
  const awaitingDecision = current?.status === 'SENT' && can('APPROVE');

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { void q.refetch(); }} />}>
      <Stack.Screen options={{ title: r.number }} />
      <ErrorBox text={error} />
      {notice ? <Card style={{ backgroundColor: '#e8f5e9', borderColor: '#c8e6c9' }}><Text style={{ color: colors.success }}>{notice}</Text></Card> : null}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title>{r.device.brand} {r.device.model}</Title>
          <StatusBadge status={r.status} />
        </View>
        <Text style={{ color: colors.text, fontSize: 15 }}>{r.problemDescription}</Text>
        <Muted>Створено {dateTime(r.createdAt)}{r.technicianName ? ` · майстер ${r.technicianName}` : ''}</Muted>
      </Card>

      {awaitingDecision && (
        <Card style={{ borderColor: colors.warning, borderWidth: 2 }}>
          <Title>Кошторис на погодження</Title>
          <Muted>Версія {current.versionNo} · термін {current.estimatedDays} дн.</Muted>
          {current.items.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ flex: 1, color: colors.text }}>{i.itemType === 'LABOR' ? '🔧 ' : '⚙️ '}{i.description}{i.quantity > 1 ? ` × ${i.quantity}` : ''}</Text>
              <Text style={{ color: colors.text }}>{money(i.lineTotal)}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', fontSize: 18, color: colors.text }}>Разом</Text>
            <Text style={{ fontWeight: '800', fontSize: 18, color: colors.text }}>{money(current.totalAmount)}</Text>
          </View>
          <Button title={`Погодити ${money(current.totalAmount)}`} variant="success" onPress={() => setDialog('approve')}
            icon={<Ionicons name="checkmark-circle" size={20} color="#fff" />} />
          <Button title="Відхилити" variant="outline" onPress={() => setDialog('reject')} />
        </Card>
      )}

      {r.diagnostic && (
        <Card>
          <Title>Діагностика</Title>
          <Text style={{ fontWeight: '700', color: colors.primary }}>{FAULT_LABEL[r.diagnostic.faultCategory] ?? r.diagnostic.faultCategory}</Text>
          <Text style={{ color: colors.text }}>{r.diagnostic.findings}</Text>
          {r.diagnostic.recommendations ? <Muted>Рекомендації: {r.diagnostic.recommendations}</Muted> : null}
        </Card>
      )}

      {current && !awaitingDecision && (
        <Card>
          <Title>Кошторис v{current.versionNo}: {money(current.totalAmount)}</Title>
          <Muted>{current.approval ? `${current.approval.decision === 'APPROVED' ? 'Погоджено' : 'Відхилено'} ${dateTime(current.approval.decidedAt)}`
            : current.status === 'SENT' ? 'Очікує рішення клієнта' : ''}</Muted>
          {current.approval?.comment ? <Muted>«{current.approval.comment}»</Muted> : null}
        </Card>
      )}
      {older.length > 0 && (
        <Pressable onPress={() => setShowOld(!showOld)}>
          <Muted style={{ color: colors.primary }}>{showOld ? 'Сховати' : 'Показати'} попередні кошториси ({older.length})</Muted>
        </Pressable>
      )}
      {showOld && older.map((e) => (
        <Card key={e.id}><Text style={{ color: colors.text }}>v{e.versionNo}: {money(e.totalAmount)} — {e.approval?.decision === 'REJECTED' ? `відхилено «${e.approval.comment}»` : e.status}</Text></Card>
      ))}

      <Card>
        <Title>Фото ({r.attachments.length})</Title>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {r.attachments.filter((a) => a.contentType.startsWith('image/')).map((a) => (
            <AuthImage key={a.id} url={a.url} style={{ width: 96, height: 96, borderRadius: 10 }} />
          ))}
        </View>
        {can('UPLOAD_PHOTO') && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="Камера" variant="outline" onPress={() => upload('camera')} /></View>
            <View style={{ flex: 1 }}><Button title="Галерея" variant="outline" onPress={() => upload('library')} /></View>
          </View>
        )}
      </Card>

      <Card>
        <Title>Історія</Title>
        <Timeline items={[...r.history].reverse()} />
      </Card>

      <Button title="Пристрій та історія ремонтів" variant="outline" onPress={() => router.push(`/device/${r.device.id}`)} />
      {can('CANCEL') && <Button title="Скасувати заявку" variant="danger" onPress={() => setDialog('cancel')} />}
      <View style={{ height: 24 }} />

      <ConfirmModal visible={dialog === 'approve'} title="Погодити кошторис?" variant="success" loading={run.isPending}
        text={`Сума ${money(current?.totalAmount)}, термін ${current?.estimatedDays} дн. Після погодження майстер почне ремонт.`}
        confirmText="Так, погоджую" onCancel={() => setDialog(null)}
        onConfirm={(c) => run.mutate({ kind: 'approve', comment: c, estimate: current })} />
      <ConfirmModal visible={dialog === 'reject'} title="Відхилити кошторис" variant="danger" comment="required"
        loading={run.isPending} text="Вкажіть причину — майстер зможе запропонувати інший варіант."
        confirmText="Відхилити" onCancel={() => setDialog(null)}
        onConfirm={(c) => run.mutate({ kind: 'reject', comment: c, estimate: current })} />
      <ConfirmModal visible={dialog === 'cancel'} title="Скасувати заявку?" variant="danger" comment="optional"
        loading={run.isPending} confirmText="Скасувати заявку" onCancel={() => setDialog(null)}
        onConfirm={(c) => run.mutate({ kind: 'cancel', comment: c })} />
    </ScrollView>
  );
}
