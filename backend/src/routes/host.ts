import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../lib/auth";
import { completePastBookings, monthIST, seatsAvailable } from "../lib/booking";
import { PLATFORM_FEE_PCT } from "../lib/constants";
import { ah, HttpError } from "../lib/http";
import { prisma } from "../lib/prisma";
import { publicUser, serializeSpace } from "../lib/serialize";

const router = Router();
router.use(requireAuth, requireRole("host"));

router.get(
  "/spaces",
  ah(async (req, res) => {
    const spaces = await prisma.space.findMany({
      where: { hostId: req.user!.id },
      include: {
        host: { select: { id: true, name: true, verified: true } },
        reviews: { select: { rating: true } },
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ spaces: spaces.map((s) => ({ ...serializeSpace(s), bookingCount: s._count.bookings })) });
  })
);

router.get(
  "/bookings",
  ah(async (req, res) => {
    await completePastBookings();
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const bookings = await prisma.booking.findMany({
      where: { space: { hostId: req.user!.id }, ...(status ? { status } : {}) },
      include: {
        space: { select: { id: true, title: true, city: true, area: true } },
        worker: { select: { id: true, name: true, email: true } },
      },
      orderBy: { start: "desc" },
    });
    res.json({ bookings });
  })
);

const decisionSchema = z.object({ action: z.enum(["accept", "decline"]) });

router.patch(
  "/bookings/:id",
  ah(async (req, res) => {
    const { action } = decisionSchema.parse(req.body);
    const b = await prisma.booking.findUnique({ where: { id: String(req.params.id) }, include: { space: true } });
    if (!b || b.space.hostId !== req.user!.id) throw new HttpError(404, "Booking not found");
    if (b.status !== "pending") throw new HttpError(400, `Booking is already ${b.status}`);
    if (action === "accept") {
      // Pending bookings already hold their seats, but re-check defensively.
      const left = await seatsAvailable(prisma, b.space, b.start, b.end, b.id);
      if (left < b.seats) throw new HttpError(409, "Not enough desks free to accept this booking");
    }
    const updated = await prisma.booking.update({
      where: { id: b.id },
      data: action === "accept" ? { status: "confirmed" } : { status: "declined", paymentStatus: "refunded" },
    });
    res.json({ booking: updated });
  })
);

const CHECKIN_GRACE_MS = 60 * 60 * 1000; // may check in up to 1 hour before the start

/** Host scans / types the worker's check-in code at the door. */
router.post(
  "/checkin",
  ah(async (req, res) => {
    const { code } = z.object({ code: z.string().trim().toUpperCase() }).parse(req.body);
    const b = await prisma.booking.findUnique({
      where: { checkInCode: code },
      include: { space: true, worker: { select: { name: true } } },
    });
    if (!b || b.space.hostId !== req.user!.id) throw new HttpError(404, "No booking with this code at your spaces");
    if (b.status !== "confirmed") throw new HttpError(400, `Booking is ${b.status}`);
    // Check-in is only possible during the booking window (with a small grace period before the start).
    const now = Date.now();
    if (now < b.start.getTime() - CHECKIN_GRACE_MS) {
      const day = new Date(b.start.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
      throw new HttpError(400, `Too early to check in: this booking starts on ${day}`);
    }
    if (now > b.end.getTime()) throw new HttpError(400, "This booking has already ended");
    const updated = await prisma.booking.update({ where: { id: b.id }, data: { checkedInAt: b.checkedInAt ?? new Date() } });
    res.json({ booking: updated, worker: b.worker.name, space: b.space.title });
  })
);

router.patch(
  "/spaces/:id/auto-accept",
  ah(async (req, res) => {
    const { autoAccept } = z.object({ autoAccept: z.boolean() }).parse(req.body);
    const s = await prisma.space.findUnique({ where: { id: String(req.params.id) } });
    if (!s || s.hostId !== req.user!.id) throw new HttpError(404, "Space not found");
    const space = await prisma.space.update({ where: { id: s.id }, data: { autoAccept } });
    res.json({ space: serializeSpace(space) });
  })
);

router.get(
  "/earnings",
  ah(async (req, res) => {
    await completePastBookings();
    const bookings = await prisma.booking.findMany({
      where: { space: { hostId: req.user!.id }, status: { in: ["confirmed", "completed"] } },
      include: { space: { select: { id: true, title: true } } },
    });
    const gross = bookings.reduce((a, b) => a + b.amount, 0);
    const fee = Math.round((gross * PLATFORM_FEE_PCT) / 100);
    const completed = bookings.filter((b) => b.status === "completed");
    const paidOut = completed.reduce((a, b) => a + b.amount, 0);
    const bySpace = new Map<string, { spaceId: string; title: string; bookings: number; gross: number }>();
    const byMonth = new Map<string, number>();
    for (const b of bookings) {
      const s = bySpace.get(b.spaceId) ?? { spaceId: b.spaceId, title: b.space.title, bookings: 0, gross: 0 };
      s.bookings++;
      s.gross += b.amount;
      bySpace.set(b.spaceId, s);
      const m = monthIST(b.start); // group by IST month (all times are IST)
      byMonth.set(m, (byMonth.get(m) ?? 0) + b.amount);
    }
    const pending = await prisma.booking.count({ where: { space: { hostId: req.user!.id }, status: "pending" } });
    res.json({
      currency: "INR",
      gross,
      platformFeePct: PLATFORM_FEE_PCT,
      platformFee: fee,
      net: gross - fee,
      // MOCK payouts: completed bookings are considered paid out, upcoming ones are "upcoming".
      paidOut: Math.round(paidOut * (1 - PLATFORM_FEE_PCT / 100)),
      upcoming: Math.round((gross - paidOut) * (1 - PLATFORM_FEE_PCT / 100)),
      bookingCount: bookings.length,
      pendingRequests: pending,
      bySpace: [...bySpace.values()].sort((a, b) => b.gross - a.gross),
      byMonth: [...byMonth.entries()].sort().map(([month, amount]) => ({ month, amount })),
    });
  })
);

/** MOCK host verification: instantly marks the host as verified (real KYC would go here). */
router.post(
  "/verify",
  ah(async (req, res) => {
    const user = await prisma.user.update({ where: { id: req.user!.id }, data: { verified: true } });
    res.json({ user: publicUser(user) });
  })
);

export default router;
