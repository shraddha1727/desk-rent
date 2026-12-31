import type { BookingType, SpaceType } from './types';

export const CITIES = ['Mumbai', 'Bangalore', 'Pune', 'Delhi'] as const;

export const TYPE_LABELS: Record<SpaceType, string> = {
  hot_desk: 'Hot desk',
  dedicated_desk: 'Dedicated desk',
  private_cabin: 'Private cabin',
  meeting_room: 'Meeting room',
  home_office: 'Home office',
};
export const SPACE_TYPES = Object.keys(TYPE_LABELS) as SpaceType[];

export const AMENITY_LABELS: Record<string, string> = {
  wifi: 'Wi-Fi',
  ac: 'AC',
  power_backup: 'Power backup',
  coffee: 'Coffee',
  parking: 'Parking',
  printer: 'Printer',
};
export const AMENITIES = Object.keys(AMENITY_LABELS);

export const BOOKING_TYPES: BookingType[] = ['hourly', 'daily', 'monthly'];
export const BOOKING_TYPE_LABELS: Record<BookingType, string> = {
  hourly: 'Hourly',
  daily: 'Daily',
  monthly: 'Monthly',
};
export const UNIT_LABELS: Record<BookingType, string> = { hourly: 'hr', daily: 'day', monthly: 'month' };

export function typeLabel(t: string) {
  return TYPE_LABELS[t as SpaceType] ?? t;
}
export function amenityLabel(a: string) {
  return AMENITY_LABELS[a] ?? a;
}

/** Formats an amount as INR with Indian digit grouping, e.g. 125000 -> ₹1,25,000 */
export function formatINR(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '-';
  const neg = n < 0;
  const [intPart, dec] = (Math.round(Math.abs(n) * 100) / 100).toString().split('.');
  let grouped = intPart;
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    grouped = `${rest},${last3}`;
  }
  return `${neg ? '-' : ''}₹${grouped}${dec ? `.${dec.padEnd(2, '0')}` : ''}`;
}

export function priceFor(
  s: { priceHourly: number | null; priceDaily: number | null; priceMonthly: number | null },
  t: BookingType,
): number | null {
  return t === 'hourly' ? s.priceHourly : t === 'daily' ? s.priceDaily : s.priceMonthly;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST_OFFSET_MS = 330 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

/** Returns a Date whose UTC fields hold the IST wall-clock time. */
function ist(d: string | Date) {
  const date = typeof d === 'string' ? new Date(d) : d;
  return new Date(date.getTime() + IST_OFFSET_MS);
}

export function formatDate(iso: string): string {
  const d = ist(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function formatTime(iso: string): string {
  const d = ist(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
export function formatRange(startIso: string, endIso: string, type: BookingType): string {
  if (type === 'hourly') return `${formatDate(startIso)}, ${formatTime(startIso)} - ${formatTime(endIso)} IST`;
  const a = formatDate(startIso);
  // end is exclusive for daily/monthly bookings; show the last day inclusive
  const b = formatDate(new Date(new Date(endIso).getTime() - 1).toISOString());
  return a === b ? a : `${a} to ${b}`;
}

/** Date in IST as YYYY-MM-DD, offset by N days from today. */
export function todayIST(offsetDays = 0): string {
  const d = ist(new Date(Date.now() + offsetDays * 86400000));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
