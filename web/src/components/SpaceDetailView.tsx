"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { AMENITY_LABELS, fmtDate, inr, istDate, TYPE_LABELS, UNIT_LABEL } from "@/lib/format";
import { useToday } from "@/lib/useToday";
import type { Availability, Booking, BookingType, Quote, SpaceDetail } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { ErrorBox, Photo, PseudoQR, SecureBadge, Spinner, Stars, VerifiedBadge, WifiBadge } from "./ui";

export function SpaceDetailView() {
  const { id } = useParams<{ id: string }>();
  const [space, setSpace] = useState<SpaceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photo, setPhoto] = useState(0);
  const [date, setDate] = useState("");
  const [avail, setAvail] = useState<Availability | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const today = useToday();

  useEffect(() => {
    setDate(istDate(1));
    api<{ space: SpaceDetail }>(`/spaces/${id}`)
      .then((r) => setSpace(r.space))
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!date) return;
    api<Availability>(`/spaces/${id}/availability?date=${date}`)
      .then(setAvail)
      .catch(() => setAvail(null));
  }, [id, date, reloadKey]);

  if (error) return <div className="mx-auto max-w-3xl p-10"><ErrorBox message={error} /></div>;
  if (!space) return <Spinner />;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <Link href="/search" className="text-sm font-medium text-teal-700 hover:underline">
        ← Back to search
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">{TYPE_LABELS[space.type]}</p>
          <h1 className="text-3xl font-bold tracking-tight">{space.title}</h1>
          <p className="mt-1 text-slate-500">
            {space.area}, {space.city}
            {space.rating != null && (
              <span className="ml-3 inline-flex items-center gap-1 text-slate-700">
                <Stars value={space.rating} /> {space.rating.toFixed(1)} · {space.reviewCount} review{space.reviewCount === 1 ? "" : "s"}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {space.host?.verified && <VerifiedBadge />}
          <WifiBadge mbps={space.wifiMbps} />
          {space.secure && <SecureBadge />}
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[2fr_1fr]">
        <Photo src={space.photos[photo]} alt={space.title} className="aspect-[16/10] w-full rounded-2xl" />
        <div className="grid grid-cols-3 gap-3 md:grid-cols-1 md:grid-rows-3">
          {space.photos.slice(0, 3).map((p, i) => (
            <button key={p + i} onClick={() => setPhoto(i)} className={`overflow-hidden rounded-xl ring-2 ${photo === i ? "ring-teal-600" : "ring-transparent"}`}>
              <Photo src={p} alt="" className="h-full max-h-40 w-full" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="card p-6">
            <h2 className="text-lg font-semibold">About this space</h2>
            <p className="mt-2 text-slate-600">{space.description || "No description provided."}</p>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">Capacity</dt>
                <dd className="font-semibold">{space.capacity} {space.capacity === 1 ? "booking at a time" : "desks"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Open</dt>
                <dd className="font-semibold">{space.openTime} – {space.closeTime}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Address</dt>
                <dd className="font-semibold">{space.address}</dd>
              </div>
            </dl>
          </section>

          <section className="card p-6">
            <h2 className="text-lg font-semibold">Trust &amp; safety</h2>
            <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <li className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold">{space.host?.verified ? "Verified host" : "Host not yet verified"}</p>
                <p className="text-slate-500">
                  {space.host?.name} · hosting since {fmtDate(space.hostSince)}
                </p>
              </li>
              <li className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold">{space.wifiMbps} Mbps Wi-Fi</p>
                <p className="text-slate-500">{space.wifiMbps >= 100 ? "Good for HD video calls" : "Fine for browsing and email"}</p>
              </li>
              <li className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold">{space.secure ? "Secure & private" : "Shared / public network"}</p>
                <p className="text-slate-500">{space.secure ? "Private network, controlled entry" : "Use a VPN for sensitive work"}</p>
              </li>
            </ul>
          </section>

          <section className="card p-6">
            <h2 className="text-lg font-semibold">Amenities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(AMENITY_LABELS).map(([k, v]) => {
                const has = space.amenities.includes(k);
                return (
                  <span key={k} className={`rounded-lg px-3 py-1.5 text-sm ${has ? "bg-teal-50 font-medium text-teal-800" : "bg-slate-50 text-slate-400 line-through"}`}>
                    {v}
                  </span>
                );
              })}
            </div>
            {space.rules && (
              <>
                <h3 className="mt-5 font-semibold">House rules</h3>
                <p className="mt-1 text-sm text-slate-600">{space.rules}</p>
              </>
            )}
          </section>

          <section className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Availability</h2>
              <input type="date" className="input w-auto" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {avail ? (
              <>
                <p className="mt-2 text-sm text-slate-500">
                  Whole day: <span className="font-semibold text-slate-800">{avail.dayFree} of {avail.capacity}</span> free
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {avail.slots.map((s) => {
                    const ratio = s.seatsFree / avail.capacity;
                    const cls = s.seatsFree <= 0 ? "bg-rose-50 text-rose-700" : ratio < 0.5 ? "bg-amber-50 text-amber-800" : "bg-teal-50 text-teal-800";
                    return (
                      <div key={s.start} className={`rounded-lg px-2 py-2 text-center text-xs ${cls}`}>
                        <div className="font-semibold">{s.start}</div>
                        <div>{s.seatsFree <= 0 ? "Full" : `${s.seatsFree} free`}</div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Loading availability...</p>
            )}
          </section>

          <section className="card p-6">
            <h2 className="text-lg font-semibold">
              Reviews {space.rating != null && <span className="text-slate-500">· {space.rating.toFixed(1)} average</span>}
            </h2>
            {space.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No reviews yet. Reviews can only be left after a completed booking.</p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {space.reviews.map((r) => (
                  <li key={r.id} className="py-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{r.author}</span>
                      <span className="text-xs text-slate-400">{fmtDate(r.createdAt)}</span>
                    </div>
                    <Stars value={r.rating} />
                    {r.comment && <p className="mt-1 text-sm text-slate-600">{r.comment}</p>}
                    <p className="mt-1 text-xs text-teal-700">Verified booking</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <BookingPanel space={space} date={date} setDate={setDate} onBooked={() => setReloadKey((k) => k + 1)} />
      </div>
    </div>
  );
}

function BookingPanel({ space, date, setDate, onBooked }: { space: SpaceDetail; date: string; setDate: (d: string) => void; onBooked: () => void }) {
  const { user } = useAuth();
  const router = useRouter();
  const offered = (["hourly", "daily", "monthly"] as BookingType[]).filter((bt) =>
    bt === "hourly" ? space.priceHourly : bt === "daily" ? space.priceDaily : space.priceMonthly
  );
  const [bt, setBt] = useState<BookingType>(offered.includes("daily") ? "daily" : offered[0]);
  const [startTime, setStartTime] = useState(space.openTime);
  const [endTime, setEndTime] = useState(() => {
    const h = Math.min(Number(space.openTime.slice(0, 2)) + 2, Number(space.closeTime.slice(0, 2)));
    return `${String(h).padStart(2, "0")}:00`;
  });
  const [days, setDays] = useState(1);
  const [months, setMonths] = useState(1);
  const [seats, setSeats] = useState(1);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState<"upi" | "card" | "netbanking">("upi");
  const [busy, setBusy] = useState(false);
  const [booked, setBooked] = useState<Booking | null>(null);
  const today = useToday();

  const body = useCallback(
    () => ({ spaceId: space.id, bookingType: bt, date, startTime, endTime, days, months, seats }),
    [space.id, bt, date, startTime, endTime, days, months, seats]
  );

  useEffect(() => {
    if (!date) return;
    setError(null);
    const t = setTimeout(() => {
      api<Quote>("/bookings/quote", { body: body() })
        .then(setQuote)
        .catch((e) => {
          setQuote(null);
          setError(e.message);
        });
    }, 250);
    return () => clearTimeout(t);
  }, [body, date]);

  const price = bt === "hourly" ? space.priceHourly : bt === "daily" ? space.priceDaily : space.priceMonthly;

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      const { booking } = await api<{ booking: Booking }>("/bookings", { body: { ...body(), payment: { method } } });
      setBooked(booking);
      setPaying(false);
      onBooked();
    } catch (e) {
      setError((e as Error).message);
      setPaying(false);
    } finally {
      setBusy(false);
    }
  };

  if (booked) {
    return (
      <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
        <div className="rounded-xl bg-teal-50 p-4 text-teal-900">
          <p className="text-lg font-semibold">{booked.status === "confirmed" ? "Booking confirmed!" : "Request sent to host"}</p>
          <p className="text-sm">
            {booked.status === "confirmed"
              ? "Show this code at the front desk to check in."
              : "The host reviews requests manually. You have been charged; you'll be refunded in full if declined."}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <PseudoQR value={booked.checkInCode} size={110} />
          <div>
            <p className="text-xs uppercase text-slate-500">Check-in code</p>
            <p className="font-mono text-xl font-bold tracking-wider">{booked.checkInCode}</p>
            <p className="mt-1 text-sm text-slate-500">Paid {inr(booked.amount)}</p>
          </div>
        </div>
        <Link href="/bookings" className="btn-primary w-full">
          View my bookings
        </Link>
        <button className="btn-secondary w-full" onClick={() => setBooked(null)}>
          Book another slot
        </button>
      </aside>
    );
  }

  return (
    <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
      <div>
        <span className="text-2xl font-bold">{inr(price)}</span>
        <span className="text-slate-500"> / {UNIT_LABEL[bt]} per desk</span>
      </div>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
        {(["hourly", "daily", "monthly"] as BookingType[]).map((t) => (
          <button
            key={t}
            disabled={!offered.includes(t)}
            onClick={() => setBt(t)}
            className={`rounded-md py-1.5 text-sm font-medium capitalize disabled:cursor-not-allowed disabled:opacity-40 ${bt === t ? "bg-white text-teal-800 shadow-sm" : "text-slate-500"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div>
        <label className="label">{bt === "hourly" ? "Date" : "Start date"}</label>
        <input type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {bt === "hourly" && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">From</label>
            <input type="time" step={1800} className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <label className="label">To</label>
            <input type="time" step={1800} className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>
      )}
      {bt === "daily" && (
        <div>
          <label className="label">Number of days</label>
          <input type="number" min={1} max={31} className="input" value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))} />
        </div>
      )}
      {bt === "monthly" && (
        <div>
          <label className="label">Months (30 days each)</label>
          <input type="number" min={1} max={12} className="input" value={months} onChange={(e) => setMonths(Math.max(1, Number(e.target.value) || 1))} />
        </div>
      )}
      <div>
        <label className="label">Desks / seats</label>
        <input type="number" min={1} max={space.capacity} className="input" value={seats} onChange={(e) => setSeats(Math.max(1, Number(e.target.value) || 1))} />
      </div>

      {quote && (
        <div className="space-y-1 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">
              {inr(quote.unitPrice)} × {quote.units} {UNIT_LABEL[bt]}{quote.units > 1 ? "s" : ""} × {seats} seat{seats > 1 ? "s" : ""}
            </span>
            <span className="font-medium">{inr(quote.amount)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
            <span>Total</span>
            <span>{inr(quote.amount)}</span>
          </div>
          <p className={quote.available ? "text-teal-700" : "text-rose-600"}>
            {quote.available ? `${quote.seatsLeft} of ${space.capacity} free for this slot` : `Only ${Math.max(0, quote.seatsLeft)} free. Pick another slot.`}
          </p>
          {!quote.autoAccept && <p className="text-amber-700">This host approves each request manually.</p>}
        </div>
      )}
      <ErrorBox message={error} />

      {!user ? (
        <button className="btn-primary w-full" onClick={() => router.push(`/login?next=/spaces/${space.id}`)}>
          Log in to book
        </button>
      ) : user.role !== "worker" ? (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Log in with a worker account to book spaces.</p>
      ) : (
        <button className="btn-primary w-full" disabled={!quote?.available} onClick={() => setPaying(true)}>
          {space.autoAccept ? "Reserve & pay" : "Request to book"}
        </button>
      )}

      {paying && quote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => !busy && setPaying(false)}>
          <div className="card w-full max-w-sm space-y-4 p-6" onClick={(e) => e.stopPropagation()}>
            <div>
              <h3 className="text-lg font-semibold">Checkout</h3>
              <p className="text-sm text-slate-500">{space.title}</p>
            </div>
            <div className="space-y-2">
              {(["upi", "card", "netbanking"] as const).map((m) => (
                <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${method === m ? "border-teal-600 bg-teal-50" : "border-slate-200"}`}>
                  <input type="radio" className="accent-teal-700" checked={method === m} onChange={() => setMethod(m)} />
                  {m === "upi" ? "UPI" : m === "card" ? "Credit / debit card" : "Netbanking"}
                </label>
              ))}
            </div>
            <div className="flex justify-between text-base font-semibold">
              <span>Pay now</span>
              <span>{inr(quote.amount)}</span>
            </div>
            <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Mock payment: no real money is charged.</p>
            <button className="btn-primary w-full" disabled={busy} onClick={pay}>
              {busy ? "Processing..." : `Pay ${inr(quote.amount)}`}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
