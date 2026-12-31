import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { SpaceCard } from '@/components/space-card';
import {
  Chip,
  ChipRow,
  EmptyState,
  ErrorBanner,
  Field,
  Ionicons,
  Loading,
  Segmented,
  SwitchRow,
  T,
} from '@/components/ui';
import { api, type SpaceSearch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { AMENITIES, amenityLabel, BOOKING_TYPES, BOOKING_TYPE_LABELS, CITIES, isDate } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { BookingType } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

const WIFI_OPTIONS = [0, 50, 100, 300];

export default function ExploreScreen() {
  const { user } = useAuth();
  const [city, setCity] = useState<string | null>(null);
  const [area, setArea] = useState('');
  const [bookingType, setBookingType] = useState<BookingType>('daily');
  const [date, setDate] = useState('');
  const [minWifi, setMinWifi] = useState(0);
  const [maxPrice, setMaxPrice] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [secure, setSecure] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const search: SpaceSearch = {
    city: city ?? undefined,
    area: area.trim() || undefined,
    bookingType,
    date: isDate(date.trim()) ? date.trim() : undefined,
    minWifi: minWifi || undefined,
    maxPrice: Number(maxPrice) > 0 ? Number(maxPrice) : undefined,
    amenities: amenities.length ? amenities.join(',') : undefined,
    secure: secure || undefined,
  };
  const searchKey = JSON.stringify(search);

  // Debounce typing so we don't hit the API on every keystroke.
  const [debouncedKey, setDebouncedKey] = useState(searchKey);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedKey(searchKey), 350);
    return () => clearTimeout(t);
  }, [searchKey]);

  const { data, error, loading, refreshing, reload } = useFetch(
    () => api.spaces(JSON.parse(debouncedKey) as SpaceSearch),
    debouncedKey,
  );

  const toggleAmenity = (a: string) =>
    setAmenities((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));

  const activeFilterCount =
    (area.trim() ? 1 : 0) +
    (search.date ? 1 : 0) +
    (minWifi ? 1 : 0) +
    (search.maxPrice ? 1 : 0) +
    amenities.length +
    (secure ? 1 : 0);

  const header = (
    <View style={{ gap: 14, paddingBottom: 6 }}>
      <View>
        <T variant="title">Hi {user?.name?.split(' ')[0] ?? 'there'}</T>
        <T variant="muted">Find a quiet desk with fast Wi-Fi near you.</T>
      </View>

      <ChipRow>
        <Chip label="All cities" selected={!city} onPress={() => setCity(null)} />
        {CITIES.map((c) => (
          <Chip key={c} label={c} selected={city === c} onPress={() => setCity(city === c ? null : c)} />
        ))}
      </ChipRow>

      <Segmented
        value={bookingType}
        onChange={setBookingType}
        options={BOOKING_TYPES.map((b) => ({ value: b, label: BOOKING_TYPE_LABELS[b] }))}
      />

      <Pressable style={styles.filterToggle} onPress={() => setShowFilters((s) => !s)}>
        <Ionicons name="options-outline" size={18} color={colors.primaryDark} />
        <T style={{ fontWeight: '700', color: colors.primaryDark, flex: 1 }}>
          Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
        </T>
        <Ionicons name={showFilters ? 'chevron-up' : 'chevron-down'} size={18} color={colors.primaryDark} />
      </Pressable>

      {showFilters ? (
        <View style={styles.filters}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field
              label="Area"
              value={area}
              onChangeText={setArea}
              placeholder="e.g. Koramangala"
              style={{ flex: 1 }}
            />
            <Field
              label="Date"
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              autoCapitalize="none"
              style={{ flex: 1 }}
            />
          </View>
          <Field
            label={`Max price per ${bookingType === 'hourly' ? 'hour' : bookingType === 'daily' ? 'day' : 'month'} (₹)`}
            value={maxPrice}
            onChangeText={(v) => setMaxPrice(v.replace(/[^0-9]/g, ''))}
            placeholder="Any"
            keyboardType="number-pad"
          />
          <View style={{ gap: 6 }}>
            <T variant="label">Minimum Wi-Fi</T>
            <ChipRow>
              {WIFI_OPTIONS.map((w) => (
                <Chip
                  key={w}
                  label={w ? `${w}+ Mbps` : 'Any'}
                  selected={minWifi === w}
                  onPress={() => setMinWifi(w)}
                />
              ))}
            </ChipRow>
          </View>
          <View style={{ gap: 6 }}>
            <T variant="label">Amenities</T>
            <ChipRow>
              {AMENITIES.map((a) => (
                <Chip key={a} label={amenityLabel(a)} selected={amenities.includes(a)} onPress={() => toggleAmenity(a)} />
              ))}
            </ChipRow>
          </View>
          <SwitchRow
            label="Secure only"
            description="Lockable cabins, CCTV or private access"
            value={secure}
            onValueChange={setSecure}
          />
        </View>
      ) : null}

      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}
      {data ? (
        <T variant="small">
          {data.count} space{data.count === 1 ? '' : 's'} found
          {search.date ? ` with free desks on ${search.date}` : ''}
        </T>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={data?.spaces ?? []}
      keyExtractor={(s) => s.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={header}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.primary} />}
      renderItem={({ item }) => (
        <SpaceCard
          space={item}
          bookingType={bookingType}
          onPress={() =>
            router.push({ pathname: '/space/[id]', params: { id: item.id, type: bookingType, date: search.date ?? '' } })
          }
        />
      )}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={
        loading && !data ? (
          <Loading />
        ) : error ? undefined : (
          <EmptyState icon="search" title="No spaces match" message="Try another city, a different date or fewer filters." />
        )
      }
    />
  );
}

function Separator() {
  return <View style={{ height: 14 }} />;
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, width: '100%', maxWidth: 760, alignSelf: 'center' },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  filters: {
    gap: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
  },
});
