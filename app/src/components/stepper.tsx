import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/lib/theme';

import { Ionicons, T } from './ui';

export function Stepper({
  label,
  value,
  onChange,
  min = 1,
  max = 99,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <T variant="label">{label}</T>
      <View style={styles.box}>
        <Pressable
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          style={[styles.btn, value <= min && { opacity: 0.4 }]}>
          <Ionicons name="remove" size={18} color={colors.primaryDark} />
        </Pressable>
        <T style={styles.value}>
          {value}
          {suffix ? ` ${suffix}${value === 1 ? '' : 's'}` : ''}
        </T>
        <Pressable
          accessibilityLabel={`Increase ${label}`}
          onPress={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          style={[styles.btn, value >= max && { opacity: 0.4 }]}>
          <Ionicons name="add" size={18} color={colors.primaryDark} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    minHeight: 48,
    paddingHorizontal: 4,
  },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { flex: 1, textAlign: 'center', fontWeight: '700' },
});
