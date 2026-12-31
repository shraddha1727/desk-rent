import { StyleSheet, View } from 'react-native';

import { colors } from '@/lib/theme';

const N = 13;

/** Simple 32-bit FNV-1a hash seeded PRNG so a code always maps to the same pattern. */
function makeRng(seed: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

function isFinder(r: number, c: number) {
  const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 4 && c >= c0 && c < c0 + 4;
  return inBox(0, 0) || inBox(0, N - 4) || inBox(N - 4, 0);
}

function finderOn(r: number, c: number) {
  const lr = r >= N - 4 ? N - 1 - r : r;
  const lc = c >= N - 4 ? N - 1 - c : c;
  if (lr === 3 || lc === 3) return false; // quiet separator
  return true; // solid 3x3 finder square
}

/** A purely decorative, deterministic QR-like grid. Not a scannable QR code. */
export function PseudoQR({ code, size = 140 }: { code: string; size?: number }) {
  const rand = makeRng(code);
  const cell = Math.max(4, Math.floor(size / N));
  const inner = cell * N;
  const cells: boolean[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      cells.push(isFinder(r, c) ? finderOn(r, c) : rand() > 0.5);
    }
  }
  return (
    <View style={[styles.wrap, { width: inner + 16, height: inner + 16 }]} accessibilityLabel="Mock check-in pattern">
      <View style={{ width: inner, height: inner, flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((on, i) => (
          <View key={i} style={{ width: cell, height: cell, backgroundColor: on ? colors.ink : 'transparent' }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
