import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../lib/auth";
import { completePastBookings, isValidYmd, makeCheckInCode, resolveBooking, seatsAvailable } from "../lib/booking";
import { BOOKING_TYPES } from "../lib/constants";
import { ah, HttpError } from "../lib/http";
import { prisma } from "../lib/prisma";
import { serializeSpace } from "../lib/serialize";

const router = Router();

const bookingSchema = z.object({
  spaceId: z.string().min(1),
  bookingType: z.enum(BOOKING_TYPES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").refine(isValidYmd, "Invalid date"),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm").optional(),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm").optional(),
  days: z.coerce.number().int().min(1).max(31).optional(),
  months: z.coerce.number().int().min(1).max(12).optional(),
  seats: z.coerce.number().int().min(1).default(1),
  note: z.string().max(500).optional(),
});

const paymentSchema = z.object({
  method: z.enum(["card", "upi", "netbanking"]).default("upi"),
  // MOCK: any value is accepted; "fail" lets you simulate a declined payment.
  simulate: z.enum(["success", "fail"]).default("success"),
});

/** Price + availability check without creating anything. */
router.post(
  "/quote",
  ah(async (req, res) => {
    const body = bookingSchema.parse(req.body);
    const space = await prisma.space.findUnique({ where: { id: body.spaceId } });
    if (!space || !space.active) throw new HttpError(404, "Space not found");
    const r = resolveBooking(space, body);
    const left = await seatsAvailable(prisma, space, r.start, r.end);
    res.json({ ...r, seatsLeft: left, available: left >= body.seats, autoAccept: space.autoAccept });
  })
);

// Everything below requires a logged-in user (quote above is public).
router.use(requireAuth);

const bookingInclude = {
  space: { include: { host: { select: { id: true, name: true, verified: true } } } },
  review: true,
} as const;

function serializeBooking<T extends { space: Parameters<typeof serializeSpace>[0] }>(b: T) {
  return { ...b, space: serializeSpace(b.space) };
}

router.post(
  "/",
  requireRole("worker"),
  ah(async (req, res) => {
    const body = bookingSchema.parse(req.body);
    const payment = paymentSchema.parse(req.body.payment ?? {});
    const booking = await prisma.$transaction(async (tx) => {
      // Lock the space row so concurrent bookings for it are serialized (prevents overbooking on Postgres).
      // (A no-op UPDATE takes the row lock; Prisma schema-qualifies it, unlike a raw query behind the pooler.)
      await tx.space.updateMany({ where: { id: body.spaceId }, data: { capacity: { increment: 0 } } });
      const space = await tx.space.findUnique({ where: { id: body.spaceId } });
      if (!space || !space.active) throw new HttpError(404, "Space not found");
      const r = resolveBooking(space, body);
      const left = await seatsAvailable(tx, space, r.start, r.end);
      if (left < body.seats) {
        throw new HttpError(
          409,
          left <= 0
            ? "Fully booked for the selected time. Try another slot."
            : `Only ${left} desk(s) left for the selected time.`
        );
      }
      // MOCK payment gateway: always succeeds unless simulate === "fail".
      if (payment.simulate === "fail") throw new HttpError(402, "Payment declined (mock)");
      const paymentRef = `MOCKPAY-${payment.method.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
      return tx.booking.create({
        data: {
          spaceId: space.id,
          workerId: req.user!.id,
          bookingType: body.bookingType,
          start: r.start,
          end: r.end,
          seats: body.seats,
          units: r.units,
          amount: r.amount,
          status: space.autoAccept ? "confirmed" : "pending",
          paymentStatus: "paid",
          paymentRef,
          checkInCode: makeCheckInCode(),
          note: body.note ?? "",
        },
        include: bookingInclude,
      });
    }, { maxWait: 10000, timeout: 20000 });
    res.status(201).json({ booking: serializeBooking(booking) });
  })
);

router.get(
  "/me",
  requireRole("worker"),
  ah(async (req, res) => {
    await completePastBookings();
    const bookings = await prisma.booking.findMany({
      where: { workerId: req.user!.id },
      include: bookingInclude,
      orderBy: { start: "desc" },
    });
    res.json({ bookings: bookings.map(serializeBooking) });
  })
);

router.get(
  "/:id",
  ah(async (req, res) => {
    await completePastBookings();
    const b = await prisma.booking.findUnique({ where: { id: String(req.params.id) }, include: bookingInclude });
    if (!b || (b.workerId !== req.user!.id && b.space.hostId !== req.user!.id)) throw new HttpError(404, "Booking not found");
    res.json({ booking: serializeBooking(b) });
  })
);

router.post(
  "/:id/cancel",
  requireRole("worker"),
  ah(async (req, res) => {
    const b = await prisma.booking.findUnique({ where: { id: String(req.params.id) } });
    if (!b || b.workerId !== req.user!.id) throw new HttpError(404, "Booking not found");
    if (!["pending", "confirmed"].includes(b.status)) throw new HttpError(400, `Cannot cancel a ${b.status} booking`);
    if (b.checkedInAt) throw new HttpError(400, "You have already checked in, so this booking can no longer be cancelled");
    if (b.start <= new Date()) throw new HttpError(400, "This booking has already started");
    const updated = await prisma.booking.update({
      where: { id: b.id },
      data: { status: "cancelled", paymentStatus: "refunded" }, // MOCK full refund
      include: bookingInclude,
    });
    res.json({ booking: serializeBooking(updated) });
  })
);

const reviewSchema = z.object({ rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(1000).default("") });

router.post(
  "/:id/review",
  requireRole("worker"),
  ah(async (req, res) => {
    await completePastBookings();
    const body = reviewSchema.parse(req.body);
    const b = await prisma.booking.findUnique({ where: { id: String(req.params.id) }, include: { review: true } });
    if (!b || b.workerId !== req.user!.id) throw new HttpError(404, "Booking not found");
    if (b.status !== "completed") throw new HttpError(400, "You can review a space only after your booking is completed");
    if (b.review) throw new HttpError(409, "You already reviewed this booking");
    const review = await prisma.review.create({
      data: { bookingId: b.id, spaceId: b.spaceId, workerId: b.workerId, rating: body.rating, comment: body.comment },
    });
    res.status(201).json({ review });
  })
);

export default router;
