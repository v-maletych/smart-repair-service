import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { notificationApi } from '@/api/endpoints';

const isNative = Platform.OS !== 'web';

if (isNative) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
}

/**
 * Expo Go has no remote push on Android (SDK 53+), so the app polls the API every 15 s and shows a LOCAL
 * notification for each new server notification (status changed, estimate sent, ...). Tapping it opens the request.
 */
export function useNotificationWatcher(enabled: boolean) {
  const qc = useQueryClient();
  const lastCount = useRef<number | null>(null);
  const shown = useRef(new Set<number>());

  const unread = useQuery({
    queryKey: ['unread'], queryFn: notificationApi.unreadCount, enabled, refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (!enabled || !isNative) return;
    (async () => {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          // eslint-disable-next-line import/namespace -- exported via `export *` re-export (tsc verifies it)
          name: 'Статуси заявок', importance: Notifications.AndroidImportance.HIGH,
        });
      }
      await Notifications.requestPermissionsAsync();
    })();
    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const requestId = resp.notification.request.content.data?.requestId;
      if (requestId) router.push(`/request/${requestId}`);
    });
    return () => sub.remove();
  }, [enabled]);

  useEffect(() => {
    const count = unread.data?.count;
    if (count == null) return;
    const prev = lastCount.current;
    lastCount.current = count;
    if (prev == null || count <= prev) return;
    // something new arrived: refresh lists and show local notifications for the new items
    qc.invalidateQueries({ queryKey: ['requests'] });
    qc.invalidateQueries({ queryKey: ['request'] });
    qc.invalidateQueries({ queryKey: ['notifications'] });
    if (!isNative) return;
    notificationApi.list(true).then((page) => {
      page.content.slice(0, count - prev).forEach((n) => {
        if (shown.current.has(n.id)) return;
        shown.current.add(n.id);
        void Notifications.scheduleNotificationAsync({
          content: { title: n.title, body: n.message ?? '', data: { requestId: n.requestId } },
          trigger: null,
        });
      });
    }).catch(() => {});
  }, [unread.data?.count, qc]);

  return unread.data?.count ?? 0;
}
