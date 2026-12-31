import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { PseudoQR } from '@/components/pseudo-qr';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Ionicons,
  Loading,
  Stars,
  StatusPill,
  T,
  type IconName,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { BOOKING_TYPE_LABELS, formatINR, formatRange, typeLabel } from '@/lib/format';
import { colors, monoFont, radius } from '@/lib/theme';
import type { Booking } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

function confirmAction(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Keep', style: 'cancel' },
    { text: 'Yes, cancel', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function MyBookingsScreen() {
  const { data, error, loading, refreshing, reload } = useFetch(() => api.myBookings());
  const bookings = data?.bookings ?? [];

  return (
    <FlatList
      data={bookings}
      keyExtractor={(b) => b.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.primary} />}
      ListHeaderComponent={error ? <ErrorBanner message={error} onRetry={reload} /> : undefined}
      renderItem={({ item }) => <BookingCard booking={item} onChanged={reload} />}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={
        loading && !data ? (
          <Loading />
        ) : error ? undefined : (
          <EmptyState
            icon="calendar-outline"
            title="No bookings yet"
            message="Find a desk on the Explore tab and book it in a few taps."
            action={<Button title="Explore spaces" onPress={() => router.navigate('/explore')} />}
          />
        )
      }
    />
  );
}

function Separator() {
  return <View style={{ height: 14 }} />;
}

function BookingCard({ booking, onChanged }: { booking: Booking; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(booking.status === 'confirmed');
  const [reviewOpen, setReviewOpen] = useState(false);

  const [now] = useState(() => Date.now());
  const isFuture = new Date(booking.end).getTime() > now;
  const canCancel = (booking.status === 'pending' || booking.status === 'confirmed') && isFuture;
  const canReview = booking.status === 'completed' && !booking.review;
  const showsCode = booking.status === 'confirmed' || booking.status === 'pending';

  function cancel() {
    confirmAction('Cancel booking?', 'Your mock payment will be refunded in full.', async () => {
      setBusy(true);
      setErr(null);
      try {
        await api.cancelBooking(booking.id);
        onChanged();
      } catch (e) {
        setErr(errorMessage(e));
      } finally {
        setBusy(false);
      }
    });
  }

  return (
    <Card style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
      <Pressable
        style={styles.header}
        onPress={() => router.push({ pathname: '/space/[id]', params: { id: booking.spaceId } })}>
        <Image
          source={booking.space?.photos?.[0] ? { uri: booking.space.photos[0] } : undefined}
          style={styles.thumb}
          contentFit="cover"
        />
        <View style={{ flex: 1, gap: 3 }}>
          <T variant="h3" numberOfLines={1}>
            {booking.space?.title ?? 'Space'}
          </T>
          <T variant="small" numberOfLines={1}>
            {booking.space ? `${typeLabel(booking.space.type)} · ${booking.space.area}, ${booking.space.city}` : ''}
          </T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>
            <StatusPill status={booking.status} />
            <Badge label={BOOKING_TYPE_LABELS[booking.bookingType]} tone="slate" />
          </View>
        </View>
      </Pressable>

      <View style={styles.body}>
        <Row icon="calendar-outline" text={formatRange(booking.start, booking.end, booking.bookingType)} />
        <Row
          icon="wallet-outline"
          text={`${formatINR(booking.amount)} · ${booking.seats} seat${booking.seats === 1 ? '' : 's'} · ${booking.paymentStatus === 'refunded' ? 'Refunded' : 'Paid'}`}
        />
        {booking.checkedInAt ? <Row icon="checkmark-done-outline" text="Checked in" /> : null}

        {showsCode ? (
          <View style={styles.codeBox}>
            <Pressable style={styles.codeHeader} onPress={() => setShowCode((s) => !s)}>
              <View style={{ flex: 1 }}>
                <T variant="small">Check-in code {booking.status === 'pending' ? '(valid once confirmed)' : ''}</T>
                <T style={styles.code}>{booking.checkInCode}</T>
              </View>
              <Ionicons name={showCode ? 'chevron-up' : 'qr-code-outline'} size={22} color={colors.primaryDark} />
            </Pressable>
            {showCode ? (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <PseudoQR code={booking.checkInCode} size={150} />
                <T variant="small">Mock code pattern. Show the code above to your host.</T>
              </View>
            ) : null}
          </View>
        ) : null}

        {booking.review ? (
          <View style={styles.reviewDone}>
            <Stars value={booking.review.rating} />
            {booking.review.comment ? <T variant="muted">{booking.review.comment}</T> : null}
          </View>
        ) : null}

        {err ? <ErrorBanner message={err} /> : null}

        {canCancel || canReview ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {canCancel ? (
              <Button title="Cancel booking" variant="danger" small loading={busy} onPress={cancel} style={{ flex: 1 }} />
            ) : null}
            {canReview && !reviewOpen ? (
              <Button
                title="Write review"
                variant="secondary"
                small
                icon="star-outline"
                onPress={() => setReviewOpen(true)}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        ) : null}

        {canReview && reviewOpen ? (
          <ReviewForm bookingId={booking.id} onDone={onChanged} onCancel={() => setReviewOpen(false)} />
        ) : null}
      </View>
    </Card>
  );
}

function ReviewForm({ bookingId, onDone, onCancel }: { bookingId: string; onDone: () => void; onCancel: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setErr(null);
    try {
      await api.review(bookingId, { rating, comment: comment.trim() });
      onDone();
    } catch (e) {
      setErr(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <View style={styles.reviewForm}>
      <T variant="label">Your rating</T>
      <Stars value={rating} onChange={setRating} size={30} />
      <Field value={comment} onChangeText={setComment} placeholder="How was the Wi-Fi, comfort, host?" multiline />
      {err ? <ErrorBanner message={err} /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Cancel" variant="outline" small onPress={onCancel} style={{ flex: 1 }} />
        <Button title="Submit review" small loading={busy} onPress={submit} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function Row({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Ionicons name={icon} size={16} color={colors.muted} />
      <T style={{ flex: 1, fontSize: 14 }}>{text}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, width: '100%', maxWidth: 760, alignSelf: 'center', flexGrow: 1 },
  header: { flexDirection: 'row', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  thumb: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.slateTint },
  body: { padding: 14, gap: 10 },
  codeBox: {
    backgroundColor: '#F0FDFA',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primaryTint,
    padding: 12,
    gap: 12,
  },
  codeHeader: { flexDirection: 'row', alignItems: 'center' },
  code: { fontFamily: monoFont, fontSize: 30, fontWeight: '800', letterSpacing: 5, color: colors.ink },
  reviewDone: { gap: 4, backgroundColor: colors.background, padding: 10, borderRadius: radius.md },
  reviewForm: { gap: 10, backgroundColor: colors.background, padding: 12, borderRadius: radius.md },
});
