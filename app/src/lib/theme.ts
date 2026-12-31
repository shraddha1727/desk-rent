import { Platform } from 'react-native';

export const colors = {
  primary: '#0F766E',
  primaryDark: '#115E59',
  primaryTint: '#CCFBF1',
  accent: '#F59E0B',
  accentTint: '#FEF3C7',
  ink: '#0F172A',
  muted: '#64748B',
  background: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  danger: '#DC2626',
  dangerTint: '#FEE2E2',
  success: '#16A34A',
  successTint: '#DCFCE7',
  info: '#2563EB',
  infoTint: '#DBEAFE',
  slateTint: '#F1F5F9',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
