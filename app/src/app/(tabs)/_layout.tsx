import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import { Ionicons, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

function icon(name: IconName) {
  return function TabBarIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  const { user } = useAuth();
  const isHost = user?.role === 'host';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { color: colors.ink, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={{ href: null, headerShown: false }} />
      <Tabs.Screen
        name="explore"
        options={{ title: 'Explore', href: isHost ? null : '/explore', tabBarIcon: icon('search') }}
      />
      <Tabs.Screen
        name="bookings"
        options={{ title: 'My Bookings', href: isHost ? null : '/bookings', tabBarIcon: icon('calendar') }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{ title: 'Dashboard', href: isHost ? '/dashboard' : null, tabBarIcon: icon('grid') }}
      />
      <Tabs.Screen
        name="requests"
        options={{ title: 'Bookings', href: isHost ? '/requests' : null, tabBarIcon: icon('file-tray-full') }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
