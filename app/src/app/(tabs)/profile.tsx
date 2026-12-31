import { ScrollView, StyleSheet, View } from 'react-native';

import { Badge, Button, Card, Ionicons, T, type IconName } from '@/components/ui';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { colors } from '@/lib/theme';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <View style={styles.avatar}>
          <T style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</T>
        </View>
        <T variant="h2">{user.name}</T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Badge label={user.role === 'host' ? 'Host' : 'Worker'} tone="teal" icon={user.role === 'host' ? 'business' : 'laptop-outline'} />
          {user.verified ? (
            <Badge label="Verified" tone="green" icon="shield-checkmark" />
          ) : (
            <Badge label="Not verified" tone="slate" icon="shield-outline" />
          )}
        </View>
      </View>

      <Card>
        <Item icon="mail-outline" label="Email" value={user.email} />
        <Item icon="person-outline" label="Role" value={user.role === 'host' ? 'Host (lists spaces)' : 'Worker (books desks)'} />
        {user.phone ? <Item icon="call-outline" label="Phone" value={user.phone} /> : null}
        <Item icon="calendar-outline" label="Member since" value={formatDate(user.createdAt)} />
      </Card>

      <Button title="Log out" variant="danger" icon="log-out-outline" onPress={logout} />
      <T variant="small" style={{ textAlign: 'center' }}>
        Nookwise MVP · API {API_URL}
      </T>
    </ScrollView>
  );
}

function Item({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.item}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <T variant="muted" style={{ width: 110 }}>
        {label}
      </T>
      <T style={{ flex: 1, fontWeight: '600' }}>{value}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  avatarText: { color: '#fff', fontSize: 34, fontWeight: '800' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
});
