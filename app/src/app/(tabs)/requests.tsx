import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  Chip,
  ChipRow,
  EmptyState,
  ErrorBanner,
  Ionicons,
  Loading,
  StatusPill,
  T,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { BOOKING_TYPE_LABELS, formatINR, formatRange } from '@/lib/format';
import { colors, monoFont } from '@/lib/theme';
import type { BookingStatus, HostBooking } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

type Filter = 'all' | Extract<BookingStatus, 'pending' | 'confirmed' | 'completed'>;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
];

export default function HostBookingsScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const { data, error, loading, refreshing, reload } = useFetch(
    () => api.hostBookings(filter === 'all' ? undefined : filter),
    filter,
  );

  return (
    <FlatList
      data={data?.bookings ?? []}
      keyExtractor={(b) => b.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 14 }}>
          <ChipRow>
            {FILTERS.map((f) => (
              <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
            ))}
          </ChipRow>
          {error ? <ErrorBanner message={error} onRetry={reload} /> : null}
        </View>
      }
      renderItem={({ item }) => <HostBookingCard booking={item} onChanged={reload} />}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={
        loading && !data ? (
          <Loading />
        ) : error ? undefined : (
          <EmptyState
            icon="file-tray-outline"
            title={filter === 'all' ? 'No bookings yet' : `No ${filter} bookings`}
            message="Bookings for your spaces will show up here."
          />
        )
      }
    />
  );
}

function Separator() {
  return <View style={{ height: 12 }} />;
}

function HostBookingCard({ booking, onChanged }: { booking: HostBooking; onChanged: () => void }) {
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function respond(action: 'accept' | 'decline') {
    setBusy(action);
    setErr(null);
    try {
      await api.respondBooking(booking.id, action);
      onChanged();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <View style={styles.row}>
        <T variant="h3" style={{ flex: 1 }} numberOfLines={1}>
          {booking.space.title}
        </T>
        <StatusPill status={booking.status} />
      </View>
      <T variant="small">
        {booking.space.area}, {booking.space.city}
      </T>
      <View style={styles.row}>
        <Ionicons name="person-circle-outline" size={18} color={colors.muted} />
        <T style={{ flex: 1, fontSize: 14 }}>
          {booking.worker.name} <T variant="small">{booking.worker.email}</T>
        </T>
      </View>
      <View style={styles.row}>
        <Ionicons name="calendar-outline" size={16} color={colors.muted} />
        <T style={{ flex: 1, fontSize: 14 }}>{formatRange(booking.start, booking.end, booking.bookingType)}</T>
      </View>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        <Badge label={BOOKING_TYPE_LABELS[booking.bookingType]} tone="slate" />
        <Badge label={`${booking.seats} seat${booking.seats === 1 ? '' : 's'}`} tone="slate" />
        <Badge label={formatINR(booking.amount)} tone="teal" />
        {booking.checkedInAt ? <Badge label="Checked in" tone="green" icon="checkmark" /> : null}
        <T variant="small" style={{ fontFamily: monoFont }}>
          #{booking.checkInCode}
        </T>
      </View>
      {err ? <ErrorBanner message={err} /> : null}
      {booking.status === 'pending' ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <Button
            title="Decline"
            variant="danger"
            small
            style={{ flex: 1 }}
            loading={busy === 'decline'}
            disabled={!!busy}
            onPress={() => respond('decline')}
          />
          <Button
            title="Accept"
            small
            icon="checkmark"
            style={{ flex: 1 }}
            loading={busy === 'accept'}
            disabled={!!busy}
            onPress={() => respond('accept')}
          />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, width: '100%', maxWidth: 760, alignSelf: 'center', flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
