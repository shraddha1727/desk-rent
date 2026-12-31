import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Stepper } from '@/components/stepper';
import {
  Badge,
  Button,
  Card,
  ChipRow,
  EmptyState,
  ErrorBanner,
  Field,
  Ionicons,
  Loading,
  Notice,
  Section,
  Segmented,
  Stars,
  T,
  type IconName,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  amenityLabel,
  BOOKING_TYPE_LABELS,
  BOOKING_TYPES,
  formatDate,
  formatINR,
  formatRange,
  isDate,
  isTime,
  priceFor,
  todayIST,
  typeLabel,
  UNIT_LABELS,
} from '@/lib/format';
import { colors, monoFont, radius } from '@/lib/theme';
import type { Booking, BookingInput, BookingType, PaymentMethod, Quote, Review, SpaceDetail } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: IconName }[] = [
  { value: 'upi', label: 'UPI', icon: 'phone-portrait-outline' },
  { value: 'card', label: 'Card', icon: 'card-outline' },
  { value: 'netbanking', label: 'Netbanking', icon: 'business-outline' },
];

export default function SpaceDetailScreen() {
  const params = useLocalSearchParams<{ id: string; type?: string; date?: string }>();
  const id = String(params.id);
  const { data, error, loading, reload } = useFetch(() => api.space(id), id);

  if (loading && !data) return <Loading />;
  if (!data) {
    return (
      <View style={{ flex: 1, padding: 16 }}>
        <ErrorBanner message={error ?? 'Space not found'} onRetry={reload} />
      </View>
    );
  }
  return (
    <SpaceDetailView
      space={data.space}
      initialType={params.type as BookingType | undefined}
      initialDate={params.date && isDate(params.date) ? params.date : todayIST()}
    />
  );
}

function SpaceDetailView({
  space,
  initialType,
  initialDate,
}: {
  space: SpaceDetail;
  initialType?: BookingType;
  initialDate: string;
}) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const photoWidth = Math.min(width, 760);
  const [photoIndex, setPhotoIndex] = useState(0);

  const availableTypes = BOOKING_TYPES.filter((t) => priceFor(space, t) !== null);
  const [bookingType, setBookingType] = useState<BookingType>(
    initialType && availableTypes.includes(initialType) ? initialType : (availableTypes[0] ?? 'daily'),
  );
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(space.openTime);
  const [endTime, setEndTime] = useState(addHours(space.openTime, 2, space.closeTime));
  const [days, setDays] = useState(1);
  const [months, setMonths] = useState(1);
  const [seats, setSeats] = useState(1);
  const [payment, setPayment] = useState<PaymentMethod>('upi');

  const [quote, setQuote] = useState<{ key: string; value: Quote } | null>(null);
  const [busy, setBusy] = useState<'quote' | 'book' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booking | null>(null);

  const dateValid = isDate(date);
  const availability = useFetch(
    () => (dateValid ? api.availability(space.id, date) : Promise.resolve(null)),
    `${space.id}:${date}`,
  );

  const input: BookingInput = {
    spaceId: space.id,
    bookingType,
    date,
    seats,
    ...(bookingType === 'hourly' ? { startTime, endTime } : bookingType === 'daily' ? { days } : { months }),
  };
  const inputKey = JSON.stringify(input);
  const currentQuote = quote?.key === inputKey ? quote.value : null;
  const isWorker = user?.role === 'worker';
  const isOwner = user?.id === space.hostId;

  function validate(): string | null {
    if (!dateValid) return 'Enter a valid date (YYYY-MM-DD).';
    if (bookingType === 'hourly') {
      if (!isTime(startTime) || !isTime(endTime)) return 'Times must be HH:mm, e.g. 09:00.';
      if (endTime <= startTime) return 'End time must be after start time.';
    }
    return null;
  }

  async function getQuote() {
    const v = validate();
    if (v) return setFormError(v);
    setBusy('quote');
    setFormError(null);
    try {
      const q = await api.quote(input);
      setQuote({ key: inputKey, value: q });
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function book() {
    setBusy('book');
    setFormError(null);
    try {
      const { booking } = await api.book({ ...input, payment: { method: payment } });
      setBooked(booking);
      setQuote(null);
      void availability.reload();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const avg =
    space.rating ??
    (space.reviews.length ? space.reviews.reduce((s, r) => s + r.rating, 0) / space.reviews.length : null);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: space.title,
          headerRight: isOwner
            ? () => (
                <Button
                  title="Edit"
                  small
                  variant="ghost"
                  icon="create-outline"
                  onPress={() => router.push({ pathname: '/host/space-form', params: { id: space.id } })}
                />
              )
            : undefined,
        }}
      />
      <View style={{ width: photoWidth, alignSelf: 'center' }}>
        {space.photos.length ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / photoWidth))}
            onScroll={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / photoWidth))}
            scrollEventThrottle={64}>
            {space.photos.map((uri) => (
              <Image
                key={uri}
                source={{ uri }}
                style={{ width: photoWidth, height: 240, backgroundColor: colors.slateTint }}
                contentFit="cover"
                transition={200}
              />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.noPhoto, { width: photoWidth }]}>
            <Ionicons name="image-outline" size={36} color={colors.muted} />
          </View>
        )}
        {space.photos.length > 1 ? (
          <View style={styles.dots}>
            {space.photos.map((p, i) => (
              <View key={p} style={[styles.dot, i === photoIndex && styles.dotActive]} />
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.content}>
        <View style={{ gap: 6 }}>
          <Badge label={typeLabel(space.type)} tone="teal" />
          <T variant="title">{space.title}</T>
          <View style={styles.row}>
            <Ionicons name="location-outline" size={15} color={colors.muted} />
            <T variant="muted" style={{ flex: 1 }}>
              {space.address ? `${space.address}, ` : ''}
              {space.area}, {space.city}
            </T>
          </View>
          <View style={styles.row}>
            <Stars value={avg ?? 0} />
            <T variant="muted">
              {avg ? `${avg.toFixed(1)} · ${space.reviewCount} review${space.reviewCount === 1 ? '' : 's'}` : 'No reviews yet'}
            </T>
          </View>
        </View>

        <ChipRow>
          {space.host?.verified ? (
            <Badge label="Verified host" tone="teal" icon="shield-checkmark" />
          ) : (
            <Badge label="Host not yet verified" tone="slate" icon="shield-outline" />
          )}
          <Badge label={`${space.wifiMbps} Mbps Wi-Fi`} tone="blue" icon="wifi" />
          {space.secure ? <Badge label="Secure / private" tone="amber" icon="lock-closed" /> : null}
          {space.autoAccept ? <Badge label="Instant booking" tone="green" icon="flash" /> : null}
        </ChipRow>

        <View style={styles.priceRow}>
          {BOOKING_TYPES.map((t) => (
            <View key={t} style={styles.priceBox}>
              <T variant="small">{BOOKING_TYPE_LABELS[t]}</T>
              <T style={{ fontWeight: '800', fontSize: 16, color: priceFor(space, t) ? colors.primaryDark : colors.muted }}>
                {priceFor(space, t) !== null ? formatINR(priceFor(space, t)) : 'n/a'}
              </T>
              <T variant="small">per {UNIT_LABELS[t]}</T>
            </View>
          ))}
        </View>

        <Card>
          <InfoRow icon="time-outline" label="Opening hours" value={`${space.openTime} - ${space.closeTime} IST`} />
          <InfoRow icon="people-outline" label="Capacity" value={`${space.capacity} seat${space.capacity === 1 ? '' : 's'}`} />
          <InfoRow
            icon="person-outline"
            label="Hosted by"
            value={`${space.host?.name ?? 'Host'}${space.hostSince ? ` · since ${formatDate(space.hostSince)}` : ''}`}
          />
        </Card>

        {space.description ? (
          <Section title="About this space">
            <T style={{ color: '#334155' }}>{space.description}</T>
          </Section>
        ) : null}

        {space.amenities.length ? (
          <Section title="Amenities">
            <ChipRow>
              {space.amenities.map((a) => (
                <Badge key={a} label={amenityLabel(a)} tone="slate" icon="checkmark-circle" />
              ))}
            </ChipRow>
          </Section>
        ) : null}

        {space.rules ? (
          <Section title="House rules">
            <Card style={{ backgroundColor: colors.accentTint, borderColor: '#FDE68A' }}>
              <T style={{ color: '#78350F' }}>{space.rules}</T>
            </Card>
          </Section>
        ) : null}

        <Section title="Availability">
          <Field label="Date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" autoCapitalize="none" />
          {!dateValid ? (
            <T variant="small">Enter a date as YYYY-MM-DD to see free seats.</T>
          ) : availability.error ? (
            <ErrorBanner message={availability.error} onRetry={availability.reload} />
          ) : availability.data ? (
            <View style={{ gap: 8 }}>
              <T variant="muted">
                {availability.data.dayFree} of {availability.data.capacity} seats free for the whole day
              </T>
              <View style={styles.slots}>
                {availability.data.slots.map((s) => {
                  const selected = bookingType === 'hourly' && s.start >= startTime && s.end <= endTime;
                  return (
                    <Pressable
                      key={s.start}
                      disabled={bookingType !== 'hourly' || s.seatsFree === 0}
                      onPress={() => {
                        setStartTime(s.start);
                        if (endTime <= s.start) setEndTime(s.end);
                      }}
                      style={[
                        styles.slot,
                        s.seatsFree === 0 && styles.slotFull,
                        selected && styles.slotSelected,
                      ]}>
                      <T style={[styles.slotTime, selected && { color: '#fff' }]}>{s.start}</T>
                      <T style={[styles.slotSeats, selected && { color: colors.primaryTint }]}>
                        {s.seatsFree === 0 ? 'Full' : `${s.seatsFree} free`}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : (
            <Loading />
          )}
        </Section>

        {isWorker ? (
          <Section title="Book this space">
            {booked ? (
              <Card style={{ borderColor: colors.primary, backgroundColor: '#F0FDFA' }}>
                <View style={styles.row}>
                  <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                  <T variant="h3">
                    {booked.status === 'confirmed' ? 'Booking confirmed' : 'Request sent to host'}
                  </T>
                </View>
                <T variant="muted">
                  {formatRange(booked.start, booked.end, booked.bookingType)} · {formatINR(booked.amount)} paid
                </T>
                <T variant="small">Check-in code</T>
                <T style={styles.code}>{booked.checkInCode}</T>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="My bookings" style={{ flex: 1 }} onPress={() => router.navigate('/bookings')} />
                  <Button title="Book again" variant="outline" style={{ flex: 1 }} onPress={() => setBooked(null)} />
                </View>
              </Card>
            ) : availableTypes.length === 0 ? (
              <T variant="muted">This space has no prices set yet.</T>
            ) : (
              <Card style={{ gap: 14 }}>
                <Segmented
                  value={bookingType}
                  onChange={setBookingType}
                  options={availableTypes.map((t) => ({ value: t, label: BOOKING_TYPE_LABELS[t] }))}
                />
                <T variant="small">
                  Booking starts on {dateValid ? date : '...'} (set the date under Availability above).
                </T>
                {bookingType === 'hourly' ? (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Field label="Start" value={startTime} onChangeText={setStartTime} placeholder="HH:mm" style={{ flex: 1 }} />
                    <Field label="End" value={endTime} onChangeText={setEndTime} placeholder="HH:mm" style={{ flex: 1 }} />
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {bookingType === 'daily' ? (
                    <Stepper label="Days" value={days} onChange={setDays} max={31} />
                  ) : bookingType === 'monthly' ? (
                    <Stepper label="Months" value={months} onChange={setMonths} max={12} />
                  ) : null}
                  <Stepper label="Seats" value={seats} onChange={setSeats} max={space.capacity} />
                </View>

                {formError ? <ErrorBanner message={formError} /> : null}

                {currentQuote ? (
                  <View style={{ gap: 12 }}>
                    <View style={styles.quote}>
                      <QuoteLine
                        label={`${formatINR(currentQuote.unitPrice)} x ${currentQuote.units} ${UNIT_LABELS[bookingType]}${currentQuote.units === 1 ? '' : 's'}${seats > 1 ? ` x ${seats} seats` : ''}`}
                        value={formatINR(currentQuote.amount)}
                      />
                      <T variant="small">{formatRange(currentQuote.start, currentQuote.end, bookingType)}</T>
                      <View style={styles.divider} />
                      <QuoteLine label="Total" value={formatINR(currentQuote.amount)} bold />
                      <T variant="small">
                        {currentQuote.available
                          ? `${currentQuote.seatsLeft} seat${currentQuote.seatsLeft === 1 ? '' : 's'} left · ${currentQuote.autoAccept ? 'Instant confirmation' : 'Host approval required'}`
                          : 'Not enough seats for this time. Try another slot or fewer seats.'}
                      </T>
                    </View>
                    {currentQuote.available ? (
                      <>
                        <T variant="label">Payment method</T>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          {PAYMENT_METHODS.map((m) => (
                            <Pressable
                              key={m.value}
                              onPress={() => setPayment(m.value)}
                              style={[styles.payOption, payment === m.value && styles.payOptionActive]}>
                              <Ionicons
                                name={m.icon}
                                size={20}
                                color={payment === m.value ? colors.primary : colors.muted}
                              />
                              <T style={{ fontWeight: '600', fontSize: 13 }}>{m.label}</T>
                            </Pressable>
                          ))}
                        </View>
                        <Notice tone="amber" icon="information-circle" message="Mock payment, no money is charged." />
                        <Button
                          title={`Pay ${formatINR(currentQuote.amount)} & book`}
                          variant="primary"
                          icon="lock-closed"
                          loading={busy === 'book'}
                          onPress={book}
                        />
                      </>
                    ) : null}
                  </View>
                ) : (
                  <Button title="Get quote" variant="secondary" loading={busy === 'quote'} onPress={getQuote} />
                )}
              </Card>
            )}
          </Section>
        ) : !isOwner ? (
          <Notice message="You're signed in as a host. Switch to a worker account to book desks." />
        ) : null}

        <Section
          title="Reviews"
          right={avg ? <T style={{ fontWeight: '700' }}>★ {avg.toFixed(1)} ({space.reviewCount})</T> : null}>
          {space.reviews.length ? (
            space.reviews.map((r) => <ReviewItem key={r.id} review={r} />)
          ) : (
            <EmptyState icon="chatbubble-ellipses-outline" title="No reviews yet" message="Be the first to work from here." />
          )}
        </Section>
      </View>
    </ScrollView>
  );
}

function addHours(time: string, h: number, max: string) {
  const [hh, mm] = time.split(':').map(Number);
  const t = `${String(Math.min(23, hh + h)).padStart(2, '0')}:${String(mm || 0).padStart(2, '0')}`;
  return t > max ? max : t;
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={[styles.row, { paddingVertical: 2 }]}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <T variant="muted" style={{ width: 110 }}>
        {label}
      </T>
      <T style={{ flex: 1, fontWeight: '600' }}>{value}</T>
    </View>
  );
}

function QuoteLine({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between' }]}>
      <T style={[{ flex: 1 }, bold && { fontWeight: '800' }]}>{label}</T>
      <T style={{ fontWeight: bold ? '800' : '600', fontSize: bold ? 18 : 15 }}>{value}</T>
    </View>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const author = typeof review.author === 'string' ? review.author : (review.author?.name ?? 'Guest');
  return (
    <Card style={{ gap: 6 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <View style={styles.row}>
          <View style={styles.avatar}>
            <T style={{ color: colors.primaryDark, fontWeight: '800' }}>{author.charAt(0).toUpperCase()}</T>
          </View>
          <T style={{ fontWeight: '700' }}>{author}</T>
        </View>
        <T variant="small">{formatDate(review.createdAt)}</T>
      </View>
      <Stars value={review.rating} />
      {review.comment ? <T style={{ color: '#334155' }}>{review.comment}</T> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 18, width: '100%', maxWidth: 760, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  noPhoto: { height: 200, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.slateTint },
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  priceRow: { flexDirection: 'row', gap: 10 },
  priceBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 10,
    gap: 2,
  },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: {
    width: 76,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
  },
  slotFull: { backgroundColor: colors.slateTint, opacity: 0.6 },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotTime: { fontWeight: '700', fontSize: 14 },
  slotSeats: { fontSize: 11, color: colors.muted },
  quote: { backgroundColor: colors.background, borderRadius: radius.md, padding: 12, gap: 6 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  payOption: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  payOptionActive: { borderColor: colors.primary, backgroundColor: '#F0FDFA' },
  code: { fontFamily: monoFont, fontSize: 30, fontWeight: '800', letterSpacing: 4, color: colors.ink },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
