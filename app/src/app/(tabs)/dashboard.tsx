import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Switch, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Ionicons,
  Loading,
  Notice,
  Section,
  T,
} from '@/components/ui';
import { api, errorMessage, type CheckInResult } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatINR, formatRange, typeLabel } from '@/lib/format';
import { colors, monoFont, radius } from '@/lib/theme';
import type { HostSpace } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

export default function DashboardScreen() {
  const { user, setUser } = useAuth();
  const earnings = useFetch(() => api.earnings());
  const spaces = useFetch(() => api.hostSpaces());
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const refreshing = earnings.refreshing || spaces.refreshing;
  const reloadAll = () => {
    void earnings.reload();
    void spaces.reload();
  };

  async function verify() {
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await api.verify();
      setUser(res.user);
    } catch (e) {
      setVerifyError(errorMessage(e));
    } finally {
      setVerifying(false);
    }
  }

  const e = earnings.data;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reloadAll} tintColor={colors.primary} />}>
      <View>
        <T variant="title">Hello, {user?.name?.split(' ')[0]}</T>
        <T variant="muted">Here is how your spaces are doing.</T>
      </View>

      {user && !user.verified ? (
        <Card style={{ borderColor: '#FDE68A', backgroundColor: colors.accentTint }}>
          <View style={styles.row}>
            <Ionicons name="shield-outline" size={22} color="#92400E" />
            <T variant="h3" style={{ color: '#78350F', flex: 1 }}>
              Get the Verified host badge
            </T>
          </View>
          <T style={{ color: '#78350F' }}>
            Verified hosts get more bookings. Complete a quick (mock) KYC check to earn the badge.
          </T>
          {verifyError ? <ErrorBanner message={verifyError} /> : null}
          <Button title="Verify me" variant="accent" icon="shield-checkmark" loading={verifying} onPress={verify} />
        </Card>
      ) : null}

      <Section title="Earnings">
        {earnings.error ? <ErrorBanner message={earnings.error} onRetry={earnings.reload} /> : null}
        {e ? (
          <View style={{ gap: 10 }}>
            <View style={styles.netCard}>
              <T style={{ color: colors.primaryTint, fontWeight: '600' }}>Net earnings</T>
              <T style={styles.netValue}>{formatINR(e.net)}</T>
              <T style={{ color: colors.primaryTint, fontSize: 13 }}>
                {e.bookingCount} booking{e.bookingCount === 1 ? '' : 's'} · after {e.platformFeePct}% platform fee
              </T>
            </View>
            <View style={styles.statGrid}>
              <Stat label="Gross" value={formatINR(e.gross)} />
              <Stat label={`Platform fee (${e.platformFeePct}%)`} value={formatINR(e.platformFee)} />
              <Stat label="Paid out" value={formatINR(e.paidOut)} />
              <Stat label="Upcoming" value={formatINR(e.upcoming)} />
            </View>
            {e.pendingRequests > 0 ? (
              <Pressable onPress={() => router.navigate('/requests')}>
                <Notice
                  tone="amber"
                  icon="notifications"
                  message={`${e.pendingRequests} booking request${e.pendingRequests === 1 ? '' : 's'} waiting for your approval. Tap to review.`}
                />
              </Pressable>
            ) : null}
          </View>
        ) : earnings.loading ? (
          <Loading />
        ) : null}
      </Section>

      <CheckInBox />

      <Section
        title="My spaces"
        right={<Button title="Add space" small icon="add" onPress={() => router.push('/host/space-form')} />}>
        {spaces.error ? <ErrorBanner message={spaces.error} onRetry={spaces.reload} /> : null}
        {spaces.data ? (
          spaces.data.spaces.length ? (
            spaces.data.spaces.map((s) => <HostSpaceRow key={s.id} space={s} />)
          ) : (
            <EmptyState
              icon="business-outline"
              title="No spaces yet"
              message="List your first desk, cabin or home office to start earning."
            />
          )
        ) : spaces.loading ? (
          <Loading />
        ) : null}
      </Section>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <T variant="small">{label}</T>
      <T style={{ fontWeight: '800', fontSize: 17 }}>{value}</T>
    </View>
  );
}

function CheckInBox() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInResult | null>(null);

  async function submit() {
    const c = code.trim().toUpperCase();
    if (!c) return setErr('Enter the guest’s check-in code.');
    setBusy(true);
    setErr(null);
    setResult(null);
    try {
      setResult(await api.checkIn(c));
      setCode('');
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Guest check-in">
      <Card>
        <T variant="muted">Ask the guest for their check-in code and enter it here.</T>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <Field
            value={code}
            onChangeText={(v) => setCode(v.toUpperCase())}
            placeholder="CODE"
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={submit}
            style={{ flex: 1 }}
          />
          <Button title="Check in" icon="log-in-outline" loading={busy} onPress={submit} />
        </View>
        {err ? <ErrorBanner message={err} /> : null}
        {result ? (
          <View style={styles.checkinOk}>
            <View style={styles.row}>
              <Ionicons name="checkmark-circle" size={22} color={colors.success} />
              <T variant="h3" style={{ color: '#166534' }}>
                {result.worker.name} checked in
              </T>
            </View>
            <T variant="muted">
              {result.space.title} · {formatRange(result.booking.start, result.booking.end, result.booking.bookingType)}
            </T>
            <T variant="small">
              {result.booking.seats} seat{result.booking.seats === 1 ? '' : 's'} · code{' '}
              <T style={{ fontFamily: monoFont, fontSize: 12 }}>{result.booking.checkInCode}</T>
            </T>
          </View>
        ) : null}
      </Card>
    </Section>
  );
}

function HostSpaceRow({ space }: { space: HostSpace }) {
  const [autoAccept, setAutoAccept] = useState(space.autoAccept);
  const [err, setErr] = useState<string | null>(null);

  async function toggle(v: boolean) {
    setAutoAccept(v);
    setErr(null);
    try {
      const res = await api.setAutoAccept(space.id, v);
      setAutoAccept(res.space.autoAccept);
    } catch (e) {
      setAutoAccept(!v);
      setErr(errorMessage(e));
    }
  }

  return (
    <Card style={{ gap: 10 }}>
      <Pressable
        style={[styles.row, { gap: 12, alignItems: 'flex-start' }]}
        onPress={() => router.push({ pathname: '/space/[id]', params: { id: space.id } })}>
        <Image
          source={space.photos[0] ? { uri: space.photos[0] } : undefined}
          style={styles.thumb}
          contentFit="cover"
        />
        <View style={{ flex: 1, gap: 3 }}>
          <T variant="h3" numberOfLines={1}>
            {space.title}
          </T>
          <T variant="small">
            {typeLabel(space.type)} · {space.area}, {space.city}
          </T>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            <Badge label={`${space.bookingCount} booking${space.bookingCount === 1 ? '' : 's'}`} tone="teal" />
            {space.rating ? <Badge label={`★ ${space.rating.toFixed(1)}`} tone="amber" /> : null}
            {!space.active ? <Badge label="Inactive" tone="red" /> : null}
          </View>
        </View>
      </Pressable>
      <View style={[styles.row, styles.autoRow]}>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '600', fontSize: 14 }}>Auto-accept bookings</T>
          <T variant="small">{autoAccept ? 'Bookings are confirmed instantly' : 'You approve each request'}</T>
        </View>
        <Switch
          value={autoAccept}
          onValueChange={toggle}
          trackColor={{ true: colors.primary, false: '#CBD5E1' }}
          thumbColor="#fff"
        />
      </View>
      {err ? <ErrorBanner message={err} /> : null}
      <Button
        title="Edit space"
        variant="outline"
        small
        icon="create-outline"
        onPress={() => router.push({ pathname: '/host/space-form', params: { id: space.id } })}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 20, paddingBottom: 40, width: '100%', maxWidth: 760, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  netCard: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, gap: 4 },
  netValue: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    gap: 2,
  },
  checkinOk: { backgroundColor: colors.successTint, borderRadius: radius.md, padding: 12, gap: 4 },
  thumb: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.slateTint },
  autoRow: { backgroundColor: colors.background, borderRadius: radius.md, padding: 10 },
});
