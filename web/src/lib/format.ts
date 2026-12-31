import type { BookingType, Space } from "./types";

export const TYPE_LABELS: Record<string, string> = {
  hot_desk: "Hot desk",
  dedicated_desk: "Dedicated desk",
  private_cabin: "Private cabin",
  meeting_room: "Meeting room",
  home_office: "Home office",
};

export const AMENITY_LABELS: Record<string, string> = {
  wifi: "Wi-Fi",
  ac: "AC",
  power_backup: "Power backup",
  coffee: "Coffee",
  parking: "Parking",
  printer: "Printer",
};

export const CITIES = ["Mumbai", "Bangalore", "Pune", "Delhi"];

export const UNIT_LABEL: Record<BookingType, string> = { hourly: "hour", daily: "day", monthly: "month" };

export function inr(n: number | null | undefined) {
  if (n == null) return "–";
  return "₹" + n.toLocaleString("en-IN");
}

export function priceFor(space: Space, bt: BookingType) {
  return bt === "hourly" ? space.priceHourly : bt === "monthly" ? space.priceMonthly : space.priceDaily;
}

/** Cheapest way to describe the space price when no booking type is selected. */
export function headlinePrice(space: Space): { amount: number; unit: string } | null {
  if (space.priceDaily) return { amount: space.priceDaily, unit: "day" };
  if (space.priceHourly) return { amount: space.priceHourly, unit: "hour" };
  if (space.priceMonthly) return { amount: space.priceMonthly, unit: "month" };
  return null;
}

const IST = "Asia/Kolkata";

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" });
}

export function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "2-digit", minute: "2-digit" });
}

export function fmtRange(b: { bookingType: BookingType; start: string; end: string; units: number }) {
  if (b.bookingType === "hourly") return `${fmtDate(b.start)}, ${fmtTime(b.start)} – ${fmtTime(b.end)}`;
  const last = new Date(new Date(b.end).getTime() - 1).toISOString();
  return `${fmtDate(b.start)} – ${fmtDate(last)} (${b.units} ${b.bookingType === "daily" ? "day" : "month"}${b.units > 1 ? "s" : ""})`;
}

/** YYYY-MM-DD in IST, offset by n days. */
export function istDate(offsetDays = 0) {
  return new Date(Date.now() + 5.5 * 3600 * 1000 + offsetDays * 86400000).toISOString().slice(0, 10);
}

export const FALLBACK_PHOTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250"><rect width="400" height="250" fill="#ccfbf1"/><rect x="120" y="120" width="160" height="12" rx="4" fill="#0f766e"/><rect x="140" y="132" width="8" height="50" fill="#0f766e"/><rect x="252" y="132" width="8" height="50" fill="#0f766e"/><rect x="170" y="80" width="60" height="40" rx="4" fill="#115e59"/></svg>`
  );
