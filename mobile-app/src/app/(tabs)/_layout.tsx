import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/auth/AuthContext';
import { useNotificationWatcher } from '@/hooks/useNotificationWatcher';
import { Loading } from '@/components/ui';
import { colors } from '@/utils/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
function TabIcon({ name, color, size }: { name: IconName; color: unknown; size: number }) {
  return <Ionicons name={name} size={size} color={typeof color === 'string' ? color : colors.primary} />;
}
const icon = (name: IconName) => {
  const Icon = ({ color, size }: { color: unknown; size: number }) => <TabIcon name={name} color={color} size={size} />;
  Icon.displayName = `TabIcon(${name})`;
  return Icon;
};

export default function TabsLayout() {
  const { user, ready } = useAuth();
  const unread = useNotificationWatcher(!!user);
  if (!ready) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  const isClient = user.role === 'CLIENT';
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerTintColor: colors.text,
      sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="requests" options={{ title: isClient ? 'Мої заявки' : 'Заявки', tabBarIcon: icon('list') }} />
      <Tabs.Screen name="new" options={{ title: 'Нова заявка', tabBarLabel: 'Нова', tabBarIcon: icon('add-circle'),
        href: isClient ? undefined : null }} />
      <Tabs.Screen name="scan" options={{ title: 'Сканувати QR', tabBarLabel: 'QR', tabBarIcon: icon('qr-code') }} />
      <Tabs.Screen name="notifications" options={{ title: 'Сповіщення', tabBarIcon: icon('notifications'),
        tabBarBadge: unread > 0 ? unread : undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Профіль', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
