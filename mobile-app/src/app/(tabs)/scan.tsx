import { useCallback, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { deviceApi } from '@/api/endpoints';
import { errorMessage } from '@/api/client';
import { Button, Card, ErrorBox, Muted, Title } from '@/components/ui';
import { colors } from '@/utils/theme';

/** QR label printed in the web app contains `smartrepair://device/{qrToken}`. */
const QR_PATTERN = /^smartrepair:\/\/device\/([0-9a-f-]{36})$/i;

export function parseQr(data: string): string | null {
  return QR_PATTERN.exec(data.trim())?.[1] ?? null;
}

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [active, setActive] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);

  // camera only runs while the tab is focused
  useFocusEffect(useCallback(() => {
    setActive(true); busy.current = false;
    return () => setActive(false);
  }, []));

  const onScanned = async ({ data }: BarcodeScanningResult) => {
    if (busy.current) return;
    busy.current = true;
    const token = parseQr(data);
    if (!token) {
      setMessage('Невідомий код. Скануйте QR-етикетку Smart Repair.');
      setTimeout(() => { busy.current = false; }, 2000);
      return;
    }
    try {
      const d = await deviceApi.byQr(token);
      setMessage(null);
      router.push(`/device/${d.device.id}`);
    } catch (e) {
      setMessage(errorMessage(e) === 'Device not found' ? 'Пристрій не знайдено серед ваших пристроїв' : errorMessage(e));
      setTimeout(() => { busy.current = false; }, 2000);
    }
  };

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={{ padding: 16 }}>
        <Card>
          <Title>Потрібен доступ до камери</Title>
          <Muted>Камера використовується лише для сканування QR-етикетки на пристрої.</Muted>
          <Button title="Дозволити камеру" onPress={requestPermission} />
        </Card>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {active && (
        <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={onScanned} />
      )}
      <View pointerEvents="none" style={{ position: 'absolute', top: '25%', alignSelf: 'center', width: 240, height: 240,
        borderWidth: 3, borderColor: '#fff', borderRadius: 24 }} />
      <View style={{ position: 'absolute', bottom: 24, left: 16, right: 16, gap: 8 }}>
        <ErrorBox text={message} />
        <View style={{ backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12, padding: 12 }}>
          <Text style={{ color: '#fff', textAlign: 'center' }}>
            Наведіть камеру на QR-етикетку пристрою, щоб відкрити історію ремонтів
            {Platform.OS === 'web' ? ' (на телефоні сканування працює в Expo Go)' : ''}
          </Text>
        </View>
      </View>
      {Platform.OS === 'web' && <Text style={{ color: colors.muted }} />}
    </View>
  );
}
