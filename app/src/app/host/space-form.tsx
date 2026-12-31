import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import {
  Button,
  Card,
  Chip,
  ChipRow,
  ErrorBanner,
  Field,
  Loading,
  Section,
  SwitchRow,
  T,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { AMENITIES, amenityLabel, CITIES, isTime, SPACE_TYPES, TYPE_LABELS } from '@/lib/format';
import type { Space, SpaceInput, SpaceType } from '@/lib/types';

type Form = {
  title: string;
  description: string;
  type: SpaceType;
  city: string;
  area: string;
  address: string;
  photos: string;
  amenities: string[];
  wifiMbps: string;
  capacity: string;
  priceHourly: string;
  priceDaily: string;
  priceMonthly: string;
  openTime: string;
  closeTime: string;
  rules: string;
  secure: boolean;
  autoAccept: boolean;
};

const EMPTY: Form = {
  title: '',
  description: '',
  type: 'hot_desk',
  city: 'Bangalore',
  area: '',
  address: '',
  photos: '',
  amenities: ['wifi'],
  wifiMbps: '100',
  capacity: '4',
  priceHourly: '',
  priceDaily: '',
  priceMonthly: '',
  openTime: '09:00',
  closeTime: '19:00',
  rules: '',
  secure: false,
  autoAccept: true,
};

function fromSpace(s: Space): Form {
  const str = (n: number | null) => (n === null || n === undefined ? '' : String(n));
  return {
    title: s.title,
    description: s.description ?? '',
    type: s.type,
    city: s.city,
    area: s.area,
    address: s.address,
    photos: s.photos.join('\n'),
    amenities: s.amenities,
    wifiMbps: String(s.wifiMbps),
    capacity: String(s.capacity),
    priceHourly: str(s.priceHourly),
    priceDaily: str(s.priceDaily),
    priceMonthly: str(s.priceMonthly),
    openTime: s.openTime,
    closeTime: s.closeTime,
    rules: s.rules ?? '',
    secure: s.secure,
    autoAccept: s.autoAccept,
  };
}

export default function SpaceFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const [form, setForm] = useState<Form | null>(editing ? null : EMPTY);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api
      .space(id)
      .then((res) => !cancelled && setForm(fromSpace(res.space)))
      .catch((e) => !cancelled && setLoadError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const title = editing ? 'Edit space' : 'Add a space';

  if (!form) {
    return (
      <View style={{ flex: 1, padding: 16 }}>
        <Stack.Screen options={{ title }} />
        {loadError ? <ErrorBanner message={loadError} /> : <Loading />}
      </View>
    );
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const digits = (v: string) => v.replace(/[^0-9]/g, '');

  function validate(f: Form): string | null {
    if (f.title.trim().length < 3) return 'Title must be at least 3 characters.';
    if (f.city.trim().length < 2) return 'City is required.';
    if (f.area.trim().length < 2) return 'Area is required.';
    if (f.address.trim().length < 3) return 'Address is required.';
    if (!(Number(f.capacity) >= 1)) return 'Capacity must be at least 1.';
    if (!f.priceHourly && !f.priceDaily && !f.priceMonthly) return 'Set at least one price (hourly, daily or monthly).';
    if (!isTime(f.openTime) || !isTime(f.closeTime)) return 'Opening hours must be HH:mm, e.g. 09:00.';
    if (f.closeTime <= f.openTime) return 'Closing time must be after opening time.';
    const bad = parsePhotos(f.photos).find((p) => !/^https?:\/\/\S+$/i.test(p));
    if (bad) return `Not a valid photo URL: ${bad}`;
    return null;
  }

  async function save() {
    if (!form) return;
    const v = validate(form);
    if (v) return setError(v);
    const price = (s: string) => (s ? Number(s) : null);
    const body: SpaceInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      city: form.city.trim(),
      area: form.area.trim(),
      address: form.address.trim(),
      photos: parsePhotos(form.photos),
      amenities: form.amenities,
      wifiMbps: Number(form.wifiMbps || 0),
      capacity: Number(form.capacity),
      priceHourly: price(form.priceHourly),
      priceDaily: price(form.priceDaily),
      priceMonthly: price(form.priceMonthly),
      openTime: form.openTime,
      closeTime: form.closeTime,
      rules: form.rules.trim(),
      secure: form.secure,
      autoAccept: form.autoAccept,
    };
    setSaving(true);
    setError(null);
    try {
      const res = id ? await api.updateSpace(id, body) : await api.createSpace(body);
      if (id) router.back();
      else router.replace({ pathname: '/space/[id]', params: { id: res.space.id } });
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Section title="Basics">
          <Card style={{ gap: 14 }}>
            <Field label="Title" value={form.title} onChangeText={(v) => set('title', v)} placeholder="Sunny desk near Indiranagar metro" />
            <Field
              label="Description"
              value={form.description}
              onChangeText={(v) => set('description', v)}
              placeholder="What makes your space great for focused work?"
              multiline
            />
            <View style={{ gap: 6 }}>
              <T variant="label">Type</T>
              <ChipRow>
                {SPACE_TYPES.map((t) => (
                  <Chip key={t} label={TYPE_LABELS[t]} selected={form.type === t} onPress={() => set('type', t)} />
                ))}
              </ChipRow>
            </View>
          </Card>
        </Section>

        <Section title="Location">
          <Card style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <T variant="label">City</T>
              <ChipRow>
                {CITIES.map((c) => (
                  <Chip key={c} label={c} selected={form.city === c} onPress={() => set('city', c)} />
                ))}
              </ChipRow>
            </View>
            <Field label="Area" value={form.area} onChangeText={(v) => set('area', v)} placeholder="Koramangala" />
            <Field label="Address" value={form.address} onChangeText={(v) => set('address', v)} placeholder="12, 5th Cross, 4th Block" />
          </Card>
        </Section>

        <Section title="Photos">
          <Card>
            <Field
              value={form.photos}
              onChangeText={(v) => set('photos', v)}
              placeholder="https://images.unsplash.com/..."
              hint="Paste image URLs, separated by commas or new lines."
              autoCapitalize="none"
              autoCorrect={false}
              multiline
            />
          </Card>
        </Section>

        <Section title="Workspace">
          <Card style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <T variant="label">Amenities</T>
              <ChipRow>
                {AMENITIES.map((a) => (
                  <Chip
                    key={a}
                    label={amenityLabel(a)}
                    selected={form.amenities.includes(a)}
                    onPress={() =>
                      set(
                        'amenities',
                        form.amenities.includes(a) ? form.amenities.filter((x) => x !== a) : [...form.amenities, a],
                      )
                    }
                  />
                ))}
              </ChipRow>
            </View>
            <View style={styles.row}>
              <Field
                label="Wi-Fi (Mbps)"
                value={form.wifiMbps}
                onChangeText={(v) => set('wifiMbps', digits(v))}
                keyboardType="number-pad"
                style={{ flex: 1 }}
              />
              <Field
                label="Capacity (seats)"
                value={form.capacity}
                onChangeText={(v) => set('capacity', digits(v))}
                keyboardType="number-pad"
                style={{ flex: 1 }}
              />
            </View>
            <View style={styles.row}>
              <Field
                label="Opens (HH:mm)"
                value={form.openTime}
                onChangeText={(v) => set('openTime', v)}
                placeholder="09:00"
                style={{ flex: 1 }}
              />
              <Field
                label="Closes (HH:mm)"
                value={form.closeTime}
                onChangeText={(v) => set('closeTime', v)}
                placeholder="19:00"
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </Section>

        <Section title="Pricing (₹)">
          <Card style={{ gap: 10 }}>
            <View style={styles.row}>
              <Field
                label="Per hour"
                value={form.priceHourly}
                onChangeText={(v) => set('priceHourly', digits(v))}
                keyboardType="number-pad"
                placeholder="-"
                style={{ flex: 1 }}
              />
              <Field
                label="Per day"
                value={form.priceDaily}
                onChangeText={(v) => set('priceDaily', digits(v))}
                keyboardType="number-pad"
                placeholder="-"
                style={{ flex: 1 }}
              />
              <Field
                label="Per month"
                value={form.priceMonthly}
                onChangeText={(v) => set('priceMonthly', digits(v))}
                keyboardType="number-pad"
                placeholder="-"
                style={{ flex: 1 }}
              />
            </View>
            <T variant="small">Leave a field empty if you don’t offer that booking type. At least one is required.</T>
          </Card>
        </Section>

        <Section title="Rules & settings">
          <Card style={{ gap: 12 }}>
            <Field
              label="House rules"
              value={form.rules}
              onChangeText={(v) => set('rules', v)}
              placeholder="No loud calls in the common area. Shoes off inside."
              multiline
            />
            <SwitchRow
              label="Secure / private"
              description="Lockable room, CCTV or access-controlled entry"
              value={form.secure}
              onValueChange={(v) => set('secure', v)}
            />
            <SwitchRow
              label="Auto-accept bookings"
              description="Confirm bookings instantly without manual approval"
              value={form.autoAccept}
              onValueChange={(v) => set('autoAccept', v)}
            />
          </Card>
        </Section>

        {error ? <ErrorBanner message={error} /> : null}
        <Button title={editing ? 'Save changes' : 'Publish space'} icon="checkmark" loading={saving} onPress={save} />
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function parsePhotos(raw: string) {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 18, paddingBottom: 48, width: '100%', maxWidth: 760, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 10 },
});
