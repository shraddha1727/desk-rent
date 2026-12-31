import type { Prisma, Space } from "@prisma/client";
import { ACTIVE_STATUSES, TZ_OFFSET } from "./constants";
import { HttpError } from "./http";
import { prisma } from "./prisma";

type Db = Prisma.TransactionClient | typeof prisma;

const DAY_MS = 24 * 3600 * 1000;
const IST_OFFSET_MS = 5.5 * 3600 * 1000;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2027-02-30, 2027-13-01, ...). */
export function isValidYmd(date: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return false;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(y, mo - 1, da));
  return d.getUTCFullYear() === y && d.getUTCMonth() === mo - 1 && d.getUTCDate() === da;
}

export function toDate(date: string, time = "00:00") {
  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  // Reject impossible calendar dates (e.g. 2027-02-30) instead of letting them roll over.
  if (!isValidYmd(date) || !tm || Number(tm[1]) > 23 || Number(tm[2]) > 59) throw new HttpError(400, "Invalid date/time");
  const d = new Date(`${date}T${time}:00${TZ_OFFSET}`);
  if (isNaN(d.getTime())) throw new HttpError(400, "Invalid date/time");
  return d;
}

/** YYYY-MM (IST) of an instant. */
export function monthIST(d: Date) {
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 7);
}

/** Today's date (YYYY-MM-DD) in IST. */
export function todayIST() {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function minutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export type BookingInput = {
  bookingType: "hourly" | "daily" | "monthly";
  date: string; // YYYY-MM-DD start date
  startTime?: string; // HH:mm (hourly)
  endTime?: string; // HH:mm (hourly)
  days?: number; // daily
  months?: number; // monthly
  seats: number;
};

/** Resolve a booking request to a concrete [start, end) range, unit count and price. */
export function resolveBooking(space: Space, input: BookingInput) {
  const { bookingType, date, seats } = input;
  let start: Date;
  let end: Date;
  let units: number;
  let unitPrice: number | null;
  if (bookingType === "hourly") {
    if (!input.startTime || !input.endTime) {
      throw new HttpError(400, "startTime and endTime are required for hourly bookings");
    }
    const s = minutes(input.startTime);
    const e = minutes(input.endTime);
    if (e <= s) throw new HttpError(400, "End time must be after start time");
    if (s < minutes(space.openTime) || e > minutes(space.closeTime)) {
      throw new HttpError(400, `This space is open ${space.openTime} to ${space.closeTime}`);
    }
    start = toDate(date, input.startTime);
    end = toDate(date, input.endTime);
    units = Math.ceil((e - s) / 60);
    unitPrice = space.priceHourly;
  } else if (bookingType === "daily") {
    units = Math.max(1, input.days ?? 1);
    start = toDate(date);
    end = new Date(start.getTime() + units * DAY_MS);
    unitPrice = space.priceDaily;
  } else {
    units = Math.max(1, input.months ?? 1);
    start = toDate(date);
    end = new Date(start.getTime() + units * 30 * DAY_MS);
    unitPrice = space.priceMonthly;
  }
  if (unitPrice == null) throw new HttpError(400, `This space does not offer ${bookingType} bookings`);
  if (seats > space.capacity) throw new HttpError(400, `This space only has ${space.capacity} desk(s)`);
  if (start < toDate(todayIST())) throw new HttpError(400, "Cannot book in the past");
  return { start, end, units, unitPrice, amount: unitPrice * units * seats };
}

/**
 * Peak number of seats occupied by active bookings at any instant within [start, end).
 * Sweeps over booking boundaries so bookings that don't overlap each other don't add up.
 */
export async function peakOccupancy(db: Db, spaceId: string, start: Date, end: Date, excludeId?: string) {
  const overlapping = await db.booking.findMany({
    where: {
      spaceId,
      status: { in: ACTIVE_STATUSES },
      start: { lt: end },
      end: { gt: start },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { start: true, end: true, seats: true },
  });
  const events: [number, number][] = [];
  for (const b of overlapping) {
    events.push([Math.max(b.start.getTime(), start.getTime()), b.seats]);
    events.push([Math.min(b.end.getTime(), end.getTime()), -b.seats]);
  }
  // Ends sort before starts at the same instant: back-to-back bookings do not overlap.
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let peak = 0;
  for (const [, delta] of events) {
    cur += delta;
    peak = Math.max(peak, cur);
  }
  return peak;
}

export async function seatsAvailable(db: Db, space: Space, start: Date, end: Date, excludeId?: string) {
  return space.capacity - (await peakOccupancy(db, space.id, start, end, excludeId));
}

export function makeCheckInCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "NW-";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

/** Lazily mark confirmed bookings whose end time has passed as completed. */
export async function completePastBookings() {
  await prisma.booking.updateMany({
    where: { status: "confirmed", end: { lt: new Date() } },
    data: { status: "completed" },
  });
}
