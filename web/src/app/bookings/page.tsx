"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RequireRole } from "@/components/RequireRole";
import { ErrorBox, Photo, PseudoQR, Spinner, StatusPill } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtRange, inr, TYPE_LABELS } from "@/lib/format";
import type { Booking } from "@/lib/types";

export default function BookingsPage() {
  return (
    <RequireRole role="worker">
      <MyBookings />
    </RequireRole>
  );
}

const TABS = [
  { key: "upcoming", label: "Upcoming", match: (b: Booking) => b.status === "pending" || b.status === "confirmed" },
  { key: "past", label: "Past", match: (b: Booking) => b.status === "completed" },
  { key: "cancelled", label: "Cancelled", match: (b: Booking) => b.status === "cancelled" || b.status === "declined" },
];

function MyBookings() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState("upcoming");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ bookings: Booking[] }>("/bookings/me")
      .then((r) => setBookings(r.bookings))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const cancel = async (b: Booking) => {
    if (!confirm(`Cancel your booking at ${b.space.title}? You'll get a full (mock) refund.`)) return;
    try {
      await api(`/bookings/${b.id}/cancel`, { method: "POST" });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const current = TABS.find((t) => t.key === tab)!;
  const list = (bookings ?? []).filter(current.match);
  if (tab === "upcoming") list.sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-bold tracking-tight">My bookings</h1>
      <div className="mt-4 flex gap-2">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`chip ${tab === t.key ? "chip-on" : "chip-off"}`}>
            {t.label} {bookings && <span className="opacity-70">({bookings.filter(t.match).length})</span>}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <ErrorBox message={error} />
      </div>
      {!bookings ? (
        <Spinner />
      ) : list.length === 0 ? (
        <div className="card mt-4 p-10 text-center text-slate-500">
          Nothing here yet.{" "}
          <Link href="/search" className="font-semibold text-teal-700 hover:underline">
            Find a desk
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {list.map((b) => (
            <BookingRow key={b.id} b={b} onCancel={() => cancel(b)} onReviewed={load} />
          ))}
        </ul>
      )}
    </div>
  );
}

function BookingRow({ b, onCancel, onReviewed }: { b: Booking; onCancel: () => void; onReviewed: () => void }) {
  const upcoming = b.status === "pending" || b.status === "confirmed";
  const canCancel = upcoming && new Date(b.start) > new Date();
  return (
    <li className="card overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <Photo src={b.space.photos[0]} alt={b.space.title} className="h-40 w-full sm:h-auto sm:w-48" />
        <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <StatusPill status={b.status} />
              <span className="text-xs text-slate-500">{TYPE_LABELS[b.space.type]} · {b.bookingType}</span>
            </div>
            <Link href={`/spaces/${b.space.id}`} className="block text-lg font-semibold hover:underline">
              {b.space.title}
            </Link>
            <p className="text-sm text-slate-500">{b.space.area}, {b.space.city}</p>
            <p className="text-sm font-medium">{fmtRange(b)}</p>
            <p className="text-sm text-slate-500">
              {b.seats} seat{b.seats > 1 ? "s" : ""} · {inr(b.amount)} · payment {b.paymentStatus}
              <span className="ml-1 font-mono text-xs text-slate-400">{b.paymentRef}</span>
            </p>
            {b.status === "pending" && <p className="text-sm text-amber-700">Waiting for the host to accept.</p>}
            {canCancel && (
              <button onClick={onCancel} className="mt-2 text-sm font-semibold text-rose-600 hover:underline">
                Cancel booking
              </button>
            )}
          </div>
          {upcoming && (
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <PseudoQR value={b.checkInCode} size={92} />
              <div>
                <p className="text-[11px] uppercase text-slate-500">Check-in code</p>
                <p className="font-mono text-lg font-bold tracking-wider">{b.checkInCode}</p>
                {b.checkedInAt && <p className="text-xs text-teal-700">Checked in</p>}
              </div>
            </div>
          )}
        </div>
      </div>
      {b.status === "completed" && <ReviewBox b={b} onDone={onReviewed} />}
    </li>
  );
}

function ReviewBox({ b, onDone }: { b: Booking; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  if (b.review) {
    return (
      <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-sm text-slate-600">
        You rated this space <span className="text-amber-500">{"★".repeat(b.review.rating)}</span>
        {b.review.comment && <> · “{b.review.comment}”</>}
      </div>
    );
  }
  if (!open) {
    return (
      <div className="border-t border-slate-100 px-5 py-3">
        <button className="text-sm font-semibold text-teal-700 hover:underline" onClick={() => setOpen(true)}>
          Rate your stay
        </button>
      </div>
    );
  }
  const submit = async () => {
    try {
      await api(`/bookings/${b.id}/review`, { body: { rating, comment } });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="space-y-3 border-t border-slate-100 px-5 py-4">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} onClick={() => setRating(i)} className={`text-2xl ${i <= rating ? "text-amber-400" : "text-slate-300"}`} aria-label={`${i} stars`}>
            ★
          </button>
        ))}
      </div>
      <textarea className="input" rows={2} placeholder="How was the Wi-Fi, noise level, safety?" value={comment} onChange={(e) => setComment(e.target.value)} />
      <ErrorBox message={error} />
      <button className="btn-primary" onClick={submit}>
        Submit review
      </button>
    </div>
  );
}
