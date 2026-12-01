import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { deviceApi, requestApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import type { DeviceType } from '@/api/types';
import { Button, Card, ErrorBox, Field, Muted, Title } from '@/components/ui';
import { pickPhotos, PhotoStrip, type LocalPhoto } from '@/components/PhotoPicker';
import { colors, DEVICE_TYPE_LABEL } from '@/utils/theme';

const MAX_PHOTOS = 5;

export default function NewRequest() {
  const qc = useQueryClient();
  const devices = useQuery({ queryKey: ['devices'], queryFn: deviceApi.list });
  const [deviceId, setDeviceId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [nd, setNd] = useState<{ deviceType: DeviceType; brand: string; model: string }>({ deviceType: 'PHONE', brand: '', model: '' });
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');

  const addPhotos = async (source: 'camera' | 'library') => {
    const r = await pickPhotos(source, MAX_PHOTOS - photos.length);
    if (typeof r === 'string') setError(r); else setPhotos([...photos, ...r].slice(0, MAX_PHOTOS));
  };

  const addDevice = async () => {
    try {
      const d = await deviceApi.create(nd);
      await qc.invalidateQueries({ queryKey: ['devices'] });
      setDeviceId(d.id); setAdding(false); setNd({ deviceType: 'PHONE', brand: '', model: '' });
    } catch (e) { setError(errorMessage(e)); }
  };

  const submit = async () => {
    setError(null);
    if (!deviceId) return setError('Оберіть пристрій');
    if (description.trim().length < 10) return setError('Опишіть проблему (мінімум 10 символів)');
    setBusy(true);
    try {
      setProgress('Створення заявки…');
      const r = await requestApi.create({ deviceId, problemDescription: description.trim(), contactPreference: 'APP' });
      const failed: string[] = [];
      for (let i = 0; i < photos.length; i++) {
        setProgress(`Завантаження фото ${i + 1}/${photos.length}…`);
        try { await requestApi.upload(r.id, photos[i]); } catch (e) { failed.push(errorMessage(e)); }
      }
      qc.invalidateQueries({ queryKey: ['requests'] });
      setDescription(''); setPhotos([]); setDeviceId(null);
      router.push({ pathname: '/request/[id]', params: { id: String(r.id), uploadFailed: String(failed.length) } });
    } catch (e) {
      setError(errorMessage(e));
    } finally { setBusy(false); setProgress(''); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <ErrorBox text={error} />
      <Card>
        <Title>1. Пристрій</Title>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(devices.data ?? []).map((d) => (
            <Pressable key={d.id} onPress={() => setDeviceId(d.id)}
              style={{ padding: 12, borderRadius: 12, borderWidth: 2,
                borderColor: deviceId === d.id ? colors.primary : colors.border,
                backgroundColor: deviceId === d.id ? '#e8f0fb' : '#fff' }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{d.brand} {d.model}</Text>
              <Muted>{DEVICE_TYPE_LABEL[d.deviceType]}</Muted>
            </Pressable>
          ))}
          <Pressable onPress={() => setAdding(!adding)}
            style={{ padding: 12, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary }}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>+ Новий пристрій</Text>
          </Pressable>
        </View>
        {adding && (
          <View style={{ gap: 10, marginTop: 8 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {(Object.keys(DEVICE_TYPE_LABEL) as DeviceType[]).map((t) => (
                <Pressable key={t} onPress={() => setNd({ ...nd, deviceType: t })}
                  style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16,
                    backgroundColor: nd.deviceType === t ? colors.primary : '#eef1f6' }}>
                  <Text style={{ color: nd.deviceType === t ? '#fff' : colors.text }}>{DEVICE_TYPE_LABEL[t]}</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Бренд" value={nd.brand} onChangeText={(v) => setNd({ ...nd, brand: v })} placeholder="Apple" />
            <Field label="Модель" value={nd.model} onChangeText={(v) => setNd({ ...nd, model: v })} placeholder="iPhone 13" />
            <Button title="Додати пристрій" variant="outline" disabled={!nd.brand.trim() || !nd.model.trim()} onPress={addDevice} />
          </View>
        )}
      </Card>
      <Card>
        <Title>2. Що сталося?</Title>
        <Field label="Опис проблеми" value={description} onChangeText={setDescription} multiline maxLength={2000}
          placeholder="Наприклад: після падіння не працює сенсор у нижній частині екрана" />
        <Muted>{description.trim().length}/2000</Muted>
      </Card>
      <Card>
        <Title>3. Фото несправності</Title>
        <PhotoStrip photos={photos} onRemove={(i) => setPhotos(photos.filter((_, j) => j !== i))} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button title="Камера" variant="outline" disabled={photos.length >= MAX_PHOTOS}
              icon={<Ionicons name="camera" size={18} color={colors.primary} />} onPress={() => addPhotos('camera')} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Галерея" variant="outline" disabled={photos.length >= MAX_PHOTOS}
              icon={<Ionicons name="images" size={18} color={colors.primary} />} onPress={() => addPhotos('library')} />
          </View>
        </View>
        <Muted>До {MAX_PHOTOS} фото, JPEG/PNG до 10 МБ</Muted>
      </Card>
      <Button title={busy ? progress : 'Надіслати заявку'} onPress={submit} loading={busy} />
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}
