import { Prisma } from "@prisma/client";
import { Request, Router } from "express";
import { z } from "zod";
import { AuthUser, requireAuth, requireRole, verifyToken } from "../lib/auth";
import { isValidYmd, minutes, resolveBooking, seatsAvailable, toDate, todayIST } from "../lib/booking";
import { AMENITIES, BOOKING_TYPES, SPACE_TYPES } from "../lib/constants";
import { ah, HttpError } from "../lib/http";
import { prisma } from "../lib/prisma";
import { serializeSpace } from "../lib/serialize";

const router = Router();

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").refine(isValidYmd, "Invalid date");

router.get("/meta", (_req, res) => {
  res.json({
    cities: ["Mumbai", "Bangalore", "Pune", "Delhi"],
    types: SPACE_TYPES,
    amenities: AMENITIES,
    bookingTypes: BOOKING_TYPES,
  });
});

const searchSchema = z.object({
  q: z.string().optional(),
  city: z.string().optional(),
  area: z.string().optional(),
  type: z.enum(SPACE_TYPES).optional(),
  bookingType: z.enum(BOOKING_TYPES).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  amenities: z.string().optional(), // comma-separated
  minWifi: z.coerce.number().optional(),
  secure: z.enum(["true", "false"]).optional(),
  verified: z.enum(["true", "false"]).optional(),
  date: ymd.optional(),
  startTime: hhmm.optional(),
  endTime: hhmm.optional(),
  seats: z.coerce.number().int().min(1).optional(),
  sort: z.enum(["recommended", "price_asc", "price_desc", "rating", "wifi"]).optional(),
});

router.get(
  "/",
  ah(async (req, res) => {
    const f = searchSchema.parse(req.query);
    const bt = f.bookingType ?? "daily";
    const priceField = bt === "hourly" ? "priceHourly" : bt === "monthly" ? "priceMonthly" : "priceDaily";
    const where: Prisma.SpaceWhereInput = { active: true };
    const and: Prisma.SpaceWhereInput[] = [];
    if (f.city) where.city = { equals: f.city.trim(), mode: "insensitive" };
    if (f.area) where.area = { contains: f.area, mode: "insensitive" };
    if (f.type) where.type = f.type;
    if (f.minWifi) where.wifiMbps = { gte: f.minWifi };
    // secure/verified are "only show ..." toggles in the UIs: "true" filters, "false" means no filter.
    if (f.secure === "true") where.secure = true;
    if (f.verified === "true") where.host = { verified: true };
    if (f.q) and.push({ OR: [{ title: { contains: f.q, mode: "insensitive" } }, { area: { contains: f.q, mode: "insensitive" } }, { description: { contains: f.q, mode: "insensitive" } }] });
    if (f.bookingType || f.minPrice != null || f.maxPrice != null) {
      and.push({ [priceField]: { not: null, ...(f.minPrice != null ? { gte: f.minPrice } : {}), ...(f.maxPrice != null ? { lte: f.maxPrice } : {}) } });
    }
    const wanted = (f.amenities || "").split(",").map((a) => a.trim().toLowerCase()).filter(Boolean);
    for (const a of wanted) and.push({ amenities: { contains: `"${a}"` } });
    if (and.length) where.AND = and;

    const spaces = await prisma.space.findMany({
      where,
      include: { host: { select: { id: true, name: true, verified: true } }, reviews: { select: { rating: true } } },
      orderBy: { createdAt: "desc" },
    });

    let results = spaces.map((s) => ({ ...serializeSpace(s), seatsLeft: null as number | null }));

    // Availability filter when a date is given.
    if (f.date) {
      const seats = f.seats ?? 1;
      const withAvail = await Promise.all(
        spaces.map(async (s, i) => {
          try {
            const { start, end } = resolveBooking(s, {
              bookingType: bt,
              date: f.date!,
              startTime: f.startTime ?? (bt === "hourly" ? s.openTime : undefined),
              endTime: f.endTime ?? (bt === "hourly" ? s.closeTime : undefined),
              seats: 1,
            });
            const left = await seatsAvailable(prisma, s, start, end);
            return left >= seats ? { ...results[i], seatsLeft: left } : null;
          } catch {
            return null;
          }
        })
      );
      results = withAvail.filter((x): x is NonNullable<typeof x> => x !== null);
    }

    const price = (s: (typeof results)[number]) => (s[priceField] as number | null) ?? Infinity;
    switch (f.sort) {
      case "price_asc":
        results.sort((a, b) => price(a) - price(b));
        break;
      case "price_desc":
        results.sort((a, b) => price(b) - price(a));
        break;
      case "rating":
        results.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;
      case "wifi":
        results.sort((a, b) => b.wifiMbps - a.wifiMbps);
        break;
      default:
        results.sort(
          (a, b) =>
            Number(!!b.host?.verified) - Number(!!a.host?.verified) || (b.rating ?? 0) - (a.rating ?? 0)
        );
    }
    res.json({ spaces: results, count: results.length });
  })
);

/** Best-effort read of the bearer token on public routes (no error when missing/invalid). */
function optionalUser(req: Request): AuthUser | null {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    return verifyToken(header.slice(7));
  } catch {
    return null;
  }
}

router.get(
  "/:id",
  ah(async (req, res) => {
    const space = await prisma.space.findUnique({
      where: { id: String(req.params.id) },
      include: {
        host: { select: { id: true, name: true, verified: true, createdAt: true } },
        reviews: { include: { worker: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    });
    if (!space) throw new HttpError(404, "Space not found");
    // Deactivated spaces are only visible to the host who owns them.
    if (!space.active && optionalUser(req)?.id !== space.hostId) throw new HttpError(404, "Space not found");
    res.json({
      space: {
        ...serializeSpace(space),
        hostSince: space.host.createdAt,
        reviews: space.reviews.map((r) => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          author: r.worker.name,
        })),
      },
    });
  })
);

/** Hour-by-hour free seats for a date, plus whole-day free seats. */
router.get(
  "/:id/availability",
  ah(async (req, res) => {
    const date = ymd.parse(req.query.date ?? todayIST());
    const space = await prisma.space.findUnique({ where: { id: String(req.params.id) } });
    if (!space || (!space.active && optionalUser(req)?.id !== space.hostId)) throw new HttpError(404, "Space not found");
    const slots: { start: string; end: string; seatsFree: number }[] = [];
    for (let m = minutes(space.openTime); m + 60 <= minutes(space.closeTime); m += 60) {
      const s = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      const e = `${String(Math.floor((m + 60) / 60)).padStart(2, "0")}:${String((m + 60) % 60).padStart(2, "0")}`;
      slots.push({ start: s, end: e, seatsFree: await seatsAvailable(prisma, space, toDate(date, s), toDate(date, e)) });
    }
    const dayStart = toDate(date);
    const dayFree = await seatsAvailable(prisma, space, dayStart, new Date(dayStart.getTime() + 86400000));
    res.json({ date, capacity: space.capacity, openTime: space.openTime, closeTime: space.closeTime, dayFree, slots });
  })
);

const spaceSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().default(""),
  type: z.enum(SPACE_TYPES),
  city: z.string().trim().min(2),
  area: z.string().trim().min(2),
  address: z.string().trim().min(3),
  photos: z.array(z.string().url()).default([]),
  amenities: z.array(z.enum(AMENITIES)).default([]),
  wifiMbps: z.coerce.number().int().min(0).max(10000),
  capacity: z.coerce.number().int().min(1).max(500),
  priceHourly: z.coerce.number().int().positive().nullable().optional(),
  priceDaily: z.coerce.number().int().positive().nullable().optional(),
  priceMonthly: z.coerce.number().int().positive().nullable().optional(),
  openTime: hhmm.default("09:00"),
  closeTime: hhmm.default("19:00"),
  rules: z.string().default(""),
  secure: z.boolean().default(false),
  autoAccept: z.boolean().default(true),
  active: z.boolean().default(true),
});

function toData(body: Partial<z.infer<typeof spaceSchema>>) {
  const { photos, amenities, ...rest } = body;
  return {
    ...rest,
    ...(photos ? { photos: JSON.stringify(photos) } : {}),
    ...(amenities ? { amenities: JSON.stringify(amenities) } : {}),
  };
}

router.post(
  "/",
  requireAuth,
  requireRole("host"),
  ah(async (req, res) => {
    const body = spaceSchema.parse(req.body);
    if (!body.priceHourly && !body.priceDaily && !body.priceMonthly) {
      throw new HttpError(400, "Set at least one of hourly, daily or monthly price");
    }
    if (minutes(body.closeTime) <= minutes(body.openTime)) throw new HttpError(400, "Closing time must be after opening time");
    const space = await prisma.space.create({
      data: { ...toData(body), hostId: req.user!.id } as Prisma.SpaceUncheckedCreateInput,
      include: { host: { select: { id: true, name: true, verified: true } } },
    });
    res.status(201).json({ space: serializeSpace(space) });
  })
);

router.put(
  "/:id",
  requireAuth,
  requireRole("host"),
  ah(async (req, res) => {
    const existing = await prisma.space.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw new HttpError(404, "Space not found");
    if (existing.hostId !== req.user!.id) throw new HttpError(403, "You can only edit your own spaces");
    const parsed = spaceSchema.partial().parse(req.body) as Record<string, unknown>;
    // Only update keys the client actually sent (schema defaults must not overwrite existing values).
    const body = Object.fromEntries(Object.entries(parsed).filter(([k]) => k in (req.body ?? {})));
    // Apply create's cross-field rules to the merged (existing + update) result.
    const merged = { ...existing, ...body } as typeof existing;
    if (!merged.priceHourly && !merged.priceDaily && !merged.priceMonthly) {
      throw new HttpError(400, "Set at least one of hourly, daily or monthly price");
    }
    if (minutes(merged.closeTime) <= minutes(merged.openTime)) throw new HttpError(400, "Closing time must be after opening time");
    const space = await prisma.space.update({
      where: { id: existing.id },
      data: toData(body),
      include: { host: { select: { id: true, name: true, verified: true } } },
    });
    res.json({ space: serializeSpace(space) });
  })
);

export default router;
