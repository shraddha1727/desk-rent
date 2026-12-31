import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatINR, priceFor, typeLabel, UNIT_LABELS } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { BookingType, Space } from '@/lib/types';

import { Badge, Ionicons, T } from './ui';

export function SpaceCard({
  space,
  bookingType,
  onPress,
}: {
  space: Space;
  bookingType: BookingType;
  onPress: () => void;
}) {
  const price = priceFor(space, bookingType);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
      <View>
        <Image
          source={space.photos[0] ? { uri: space.photos[0] } : undefined}
          style={styles.photo}
          contentFit="cover"
          transition={200}
          placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4' }}
        />
        <View style={styles.typeTag}>
          <T style={styles.typeTagText}>{typeLabel(space.type)}</T>
        </View>
        {typeof space.seatsLeft === 'number' ? (
          <View style={[styles.typeTag, styles.seatsTag]}>
            <T style={styles.typeTagText}>
              {space.seatsLeft} seat{space.seatsLeft === 1 ? '' : 's'} left
            </T>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <View style={styles.row}>
          <T variant="h3" style={{ flex: 1 }} numberOfLines={1}>
            {space.title}
          </T>
          <View style={styles.rating}>
            <Ionicons name="star" size={14} color={colors.accent} />
            <T style={{ fontWeight: '700', fontSize: 14 }}>{space.rating ? space.rating.toFixed(1) : 'New'}</T>
            {space.reviewCount ? <T variant="small">({space.reviewCount})</T> : null}
          </View>
        </View>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={14} color={colors.muted} />
          <T variant="muted" numberOfLines={1} style={{ flex: 1 }}>
            {space.area}, {space.city}
          </T>
          <Ionicons name="wifi" size={14} color={colors.muted} />
          <T variant="muted">{space.wifiMbps} Mbps</T>
        </View>
        <View style={[styles.row, { marginTop: 4 }]}>
          <View style={styles.badges}>
            {space.host?.verified ? <Badge label="Verified host" tone="teal" icon="shield-checkmark" /> : null}
            {space.secure ? <Badge label="Secure" tone="blue" icon="lock-closed" /> : null}
          </View>
          <T style={styles.price}>
            {price !== null ? formatINR(price) : '-'}
            <T variant="small"> /{UNIT_LABELS[bookingType]}</T>
          </T>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  photo: { width: '100%', height: 170, backgroundColor: colors.slateTint },
  typeTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  seatsTag: { left: undefined, right: 10, backgroundColor: colors.primary },
  typeTagText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  body: { padding: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  price: { fontSize: 17, fontWeight: '800', color: colors.primaryDark },
});
