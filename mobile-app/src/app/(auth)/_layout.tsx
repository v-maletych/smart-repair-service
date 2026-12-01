import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';

export default function AuthLayout() {
  const { user, ready } = useAuth();
  if (ready && user) return <Redirect href="/requests" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
